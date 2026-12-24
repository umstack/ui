import { appendFile, chmod, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const localhostHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])
const runtimeDepFields = ['dependencies', 'optionalDependencies', 'peerDependencies']

/** Check whether a registry URL points strictly to loopback/localhost. */
export function isLocalhostRegistry(registryUrl) {
  try {
    const parsed = new URL(registryUrl)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && localhostHosts.has(parsed.hostname.toLowerCase())
  } catch {
    return false
  }
}

/** Validate a target registry URL and optionally refuse any non-localhost destination. */
export function normalizeRegistryUrl(registryUrl, { localhostOnly = false } = {}) {
  if (typeof registryUrl !== 'string' || !registryUrl.trim()) {
    throw new Error('A target --registry URL is required.')
  }
  let parsed
  try {
    parsed = new URL(registryUrl.trim())
  } catch {
    throw new Error(`Invalid registry URL: ${registryUrl}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported registry protocol: ${parsed.protocol}`)
  }
  if (localhostOnly && !isLocalhostRegistry(parsed.href)) {
    throw new Error(`Refusing non-localhost registry "${parsed.href}" while --localhost-only is active.`)
  }
  return parsed.href.replace(/\/+$/, '')
}

/** Format the registry host/path prefix for an .npmrc _authToken entry. */
export function npmrcRegistryKey(registryUrl) {
  const parsed = new URL(registryUrl)
  const pathname = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`
  return `//${parsed.host}${pathname}:_authToken`
}

/** Encode a package name for npm-compatible registry metadata lookups. */
export function encodeRegistryPackageName(name) {
  if (name.startsWith('@')) {
    return `@${encodeURIComponent(name.slice(1))}`
  }
  return encodeURIComponent(name)
}

/** Detect any workspace: protocol ranges that leaked into a packed manifest. */
export function findWorkspaceRanges(manifest) {
  const leaks = []
  for (const field of runtimeDepFields) {
    const deps = manifest[field]
    if (!deps || typeof deps !== 'object') continue
    for (const [dep, range] of Object.entries(deps)) {
      if (typeof range === 'string' && range.startsWith('workspace:')) {
        leaks.push(`${manifest.name} ${field}.${dep}: ${range}`)
      }
    }
  }
  return leaks
}

/** Filter packages for scope-constrained registries such as GitHub Packages. */
export function selectPackagesForRegistry(entries, { scopeOwner } = {}) {
  if (!scopeOwner) {
    return { included: [...entries], excluded: [] }
  }
  const normalizedOwner = scopeOwner.trim().toLowerCase()
  if (!normalizedOwner) {
    throw new Error('--scope-owner must be non-empty when provided.')
  }
  const expectedPrefix = `@${normalizedOwner}/`
  const included = []
  const excluded = []
  for (const entry of entries) {
    const name = entry.manifest.name
    if (name.toLowerCase().startsWith(expectedPrefix)) {
      included.push(entry)
    } else {
      const scope = name.startsWith('@') ? name.slice(0, name.indexOf('/')) : '<unscoped>'
      excluded.push({ ...entry, reason: `package scope "${scope}" does not match repository owner "@${normalizedOwner}"` })
    }
  }
  return { included, excluded }
}

/** Order packages so internal dependencies are published before their dependents. */
export function orderPackagesTopologically(entries) {
  const byName = new Map()
  for (const entry of entries) {
    const name = entry.manifest.name
    if (byName.has(name)) throw new Error(`Duplicate tarball for package ${name}`)
    byName.set(name, entry)
  }

  const inDegree = new Map()
  const dependents = new Map()
  for (const name of byName.keys()) {
    inDegree.set(name, 0)
    dependents.set(name, [])
  }

  for (const [name, entry] of byName) {
    const internalDeps = new Set()
    for (const field of runtimeDepFields) {
      const deps = entry.manifest[field]
      if (!deps || typeof deps !== 'object') continue
      for (const depName of Object.keys(deps)) {
        if (depName !== name && byName.has(depName)) internalDeps.add(depName)
      }
    }
    inDegree.set(name, internalDeps.size)
    for (const depName of internalDeps) {
      dependents.get(depName).push(name)
    }
  }

  const ready = [...inDegree.entries()]
    .filter(([, degree]) => degree === 0)
    .map(([name]) => name)
    .sort()

  const ordered = []
  while (ready.length) {
    const current = ready.shift()
    ordered.push(byName.get(current))
    for (const dependent of dependents.get(current)) {
      const nextDegree = inDegree.get(dependent) - 1
      inDegree.set(dependent, nextDegree)
      if (nextDegree === 0) {
        ready.push(dependent)
        ready.sort()
      }
    }
  }

  if (ordered.length !== entries.length) {
    const remaining = [...inDegree.entries()].filter(([, degree]) => degree > 0).map(([name]) => name).sort()
    throw new Error(`Circular dependency detected among tarballs: ${remaining.join(', ')}`)
  }
  return ordered
}

/** Check whether a specific package version is already published on the target registry. */
export async function isVersionPublished(registryUrl, name, version, { authToken, fetchImpl = fetch } = {}) {
  const url = `${registryUrl}/${encodeRegistryPackageName(name)}`
  const headers = { accept: 'application/json' }
  if (authToken) headers.authorization = `Bearer ${authToken}`
  const response = await fetchImpl(url, { headers })
  if (response.status === 404) return false
  if (!response.ok) {
    throw new Error(`Registry lookup failed for ${name}@${version} at ${url}: HTTP ${response.status}`)
  }
  const metadata = await response.json()
  return Boolean(metadata?.versions && Object.prototype.hasOwnProperty.call(metadata.versions, version))
}

/** Recognize registry conflict messages when a version was already published concurrently. */
export function isAlreadyPublishedError(output) {
  return /(?:EPUBLISHCONFLICT|cannot publish over the previously published versions|already exists|version already present)/i.test(output ?? '')
}

/** Inspect a packed tarball's manifest and verify required root files and resolved ranges. */
export function inspectTarball(tarballPath) {
  const listResult = spawnSync('tar', ['-tzf', tarballPath], { encoding: 'utf8' })
  if (listResult.status !== 0) {
    throw new Error(`Failed to list tarball ${tarballPath}: ${listResult.stderr}`)
  }
  const files = listResult.stdout.split('\n').map(line => line.trim()).filter(Boolean)
  const fileSet = new Set(files)

  const manifestResult = spawnSync('tar', ['-xOf', tarballPath, 'package/package.json'], { encoding: 'utf8' })
  if (manifestResult.status !== 0) {
    throw new Error(`Failed to read package/package.json from ${tarballPath}: ${manifestResult.stderr}`)
  }
  const manifest = JSON.parse(manifestResult.stdout)
  const errors = []

  if (!fileSet.has('package/LICENSE')) {
    errors.push(`${manifest.name}: tarball missing root LICENSE`)
  }
  if (!fileSet.has('package/README.md')) {
    errors.push(`${manifest.name}: tarball missing root README.md`)
  }
  errors.push(...findWorkspaceRanges(manifest))

  return { tarballPath, manifest, files, errors }
}

/** Build the exact pnpm publish argument vector for one tarball. */
export function buildPublishArgs({
  tarballPath,
  registryUrl,
  tag,
  access,
  provenance = false,
  dryRun = false,
  npmrcPath,
}) {
  const args = [
    'publish',
    tarballPath,
    '--registry',
    registryUrl,
    '--no-git-checks',
    '--ignore-scripts',
  ]
  if (tag) args.push('--tag', tag)
  if (access) args.push('--access', access)
  if (provenance) args.push('--provenance')
  if (dryRun) args.push('--dry-run')
  if (npmrcPath) args.push('--npmrc-auth-file', npmrcPath)
  return args
}

/** Publish all inspected tarballs in topological order with isolated auth and partial-publish resume. */
export async function publishTarballDirectory({
  dir,
  registryUrl,
  tag = 'latest',
  access,
  provenance = false,
  dryRun = false,
  scopeOwner,
  authToken,
  requireAuth = false,
  localhostOnly = false,
  summaryPath,
}) {
  const normalizedRegistry = normalizeRegistryUrl(registryUrl, { localhostOnly })
  if (requireAuth && !dryRun && !authToken) {
    throw new Error(`Authentication token is required to publish to ${normalizedRegistry}.`)
  }

  const resolvedDir = resolve(dir)
  const entries = (await readdir(resolvedDir))
    .filter(name => name.endsWith('.tgz'))
    .sort()
    .map(name => inspectTarball(join(resolvedDir, name)))

  if (!entries.length) {
    throw new Error(`No .tgz tarballs found in ${resolvedDir}`)
  }

  const inspectionErrors = entries.flatMap(entry => entry.errors)
  if (inspectionErrors.length) {
    throw new Error(`Tarball verification failed before publishing:\n${inspectionErrors.join('\n')}`)
  }

  const { included, excluded } = selectPackagesForRegistry(entries, { scopeOwner })
  const ordered = orderPackagesTopologically(included)

  const results = {
    registry: normalizedRegistry,
    tag,
    dryRun,
    published: [],
    skipped: [],
    excluded: excluded.map(entry => ({
      name: entry.manifest.name,
      version: entry.manifest.version,
      reason: entry.reason,
    })),
  }

  for (const item of results.excluded) {
    console.log(`Excluding ${item.name}@${item.version} for ${normalizedRegistry}: ${item.reason}`)
  }

  if (!ordered.length) {
    console.log(`No packages eligible for ${normalizedRegistry}; skipping publication.`)
    if (summaryPath) await writeSummary(summaryPath, results)
    return results
  }

  const tempDir = await mkdtemp(join(tmpdir(), 'umstack-publish-rc-'))
  await chmod(tempDir, 0o700)
  const npmrcPath = join(tempDir, '.npmrc')
  try {
    const npmrcContent = authToken
      ? `${npmrcRegistryKey(normalizedRegistry)}=${authToken}\n`
      : ''
    await writeFile(npmrcPath, npmrcContent, { mode: 0o600 })

    const childEnv = {
      ...process.env,
      npm_config_userconfig: npmrcPath,
    }
    delete childEnv.NODE_AUTH_TOKEN
    delete childEnv.NPM_TOKEN

    for (const entry of ordered) {
      const { name, version } = entry.manifest
      if (!dryRun) {
        const alreadyPublished = await isVersionPublished(normalizedRegistry, name, version, { authToken })
        if (alreadyPublished) {
          console.log(`Skipping ${name}@${version}: already published on ${normalizedRegistry}`)
          results.skipped.push({ name, version })
          continue
        }
      }

      const args = buildPublishArgs({
        tarballPath: entry.tarballPath,
        registryUrl: normalizedRegistry,
        tag,
        access,
        provenance,
        dryRun,
        npmrcPath,
      })

      console.log(`${dryRun ? '[dry-run] ' : ''}Publishing ${name}@${version} to ${normalizedRegistry} (tag: ${tag})`)
      const run = spawnSync('pnpm', args, {
        encoding: 'utf8',
        env: childEnv,
      })
      if (run.stdout) process.stdout.write(run.stdout)
      if (run.stderr) process.stderr.write(run.stderr)

      if (run.status !== 0) {
        const combined = `${run.stdout ?? ''}\n${run.stderr ?? ''}`
        if (!dryRun && isAlreadyPublishedError(combined)) {
          console.log(`Skipping ${name}@${version}: registry reported version already published`)
          results.skipped.push({ name, version })
          continue
        }
        throw new Error(`Failed to publish ${name}@${version} to ${normalizedRegistry} (exit ${run.status})`)
      }

      results.published.push({ name, version })
    }
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }

  if (summaryPath) await writeSummary(summaryPath, results)
  return results
}

async function writeSummary(summaryPath, results) {
  const lines = [
    `### Publish summary (${results.registry}${results.dryRun ? ' — dry run' : ''})`,
    '',
    `- Dist-tag: \`${results.tag}\``,
    `- ${results.dryRun ? 'Verified (dry-run)' : 'Published'}: ${results.published.length}`,
    `- Skipped (already published): ${results.skipped.length}`,
    `- Excluded: ${results.excluded.length}`,
  ]
  if (results.published.length) {
    lines.push('', '| Package | Version | Status |', '| --- | --- | --- |')
    for (const pkg of results.published) {
      lines.push(`| \`${pkg.name}\` | \`${pkg.version}\` | ${results.dryRun ? 'dry-run ok' : 'published'} |`)
    }
    for (const pkg of results.skipped) {
      lines.push(`| \`${pkg.name}\` | \`${pkg.version}\` | skipped (already published) |`)
    }
    for (const pkg of results.excluded) {
      lines.push(`| \`${pkg.name}\` | \`${pkg.version}\` | excluded (${pkg.reason}) |`)
    }
  } else if (results.skipped.length || results.excluded.length) {
    lines.push('', '| Package | Version | Status |', '| --- | --- | --- |')
    for (const pkg of results.skipped) {
      lines.push(`| \`${pkg.name}\` | \`${pkg.version}\` | skipped (already published) |`)
    }
    for (const pkg of results.excluded) {
      lines.push(`| \`${pkg.name}\` | \`${pkg.version}\` | excluded (${pkg.reason}) |`)
    }
  }
  lines.push('')
  await appendFile(summaryPath, `${lines.join('\n')}\n`)
}

function parseCliArgs(argv) {
  const options = {
    dir: '',
    registryUrl: '',
    tag: 'latest',
    access: undefined,
    provenance: false,
    dryRun: false,
    scopeOwner: undefined,
    authEnv: undefined,
    requireAuth: false,
    localhostOnly: false,
  }
  const requireValue = (flag, index) => {
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) throw new Error(`${flag} requires a value`)
    return value
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--dir') options.dir = requireValue(arg, i++)
    else if (arg === '--registry') options.registryUrl = requireValue(arg, i++)
    else if (arg === '--tag') options.tag = requireValue(arg, i++)
    else if (arg === '--access') options.access = requireValue(arg, i++)
    else if (arg === '--scope-owner') options.scopeOwner = requireValue(arg, i++)
    else if (arg === '--auth-env') options.authEnv = requireValue(arg, i++)
    else if (arg === '--provenance') options.provenance = true
    else if (arg === '--dry-run') options.dryRun = true
    else if (arg === '--require-auth') options.requireAuth = true
    else if (arg === '--localhost-only') options.localhostOnly = true
    else throw new Error(`Unknown argument: ${arg}`)
  }
  if (!options.dir) throw new Error('--dir is required')
  if (!options.registryUrl) throw new Error('--registry is required')
  return options
}

if (import.meta.main) {
  const options = parseCliArgs(process.argv.slice(2))
  const authToken = options.authEnv ? process.env[options.authEnv] || '' : ''
  await publishTarballDirectory({
    dir: options.dir,
    registryUrl: options.registryUrl,
    tag: options.tag,
    access: options.access,
    provenance: options.provenance,
    dryRun: options.dryRun,
    scopeOwner: options.scopeOwner,
    authToken: authToken || undefined,
    requireAuth: options.requireAuth,
    localhostOnly: options.localhostOnly,
    summaryPath: process.env.GITHUB_STEP_SUMMARY,
  })
}
