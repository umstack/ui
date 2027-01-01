import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { chmod, mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  encodeRegistryPackageName,
  findWorkspaceRanges,
  lookupVersion,
  normalizeRegistryUrl,
  npmrcRegistryKey,
  publishTarballDirectory,
} from './publish-tarballs.mjs'
import { workspacePackages } from './workspace-packages.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Derive Verdaccio package rules that NEVER proxy workspace package names upstream. */
export function buildVerdaccioConfig({ storageDir, htpasswdPath, packageNames }) {
  const scopes = new Set()
  const unscoped = new Set()
  for (const name of packageNames) {
    if (name.startsWith('@')) {
      scopes.add(`${name.slice(0, name.indexOf('/'))}/*`)
    } else {
      unscoped.add(name)
    }
  }
  const localPatterns = [...[...scopes].sort(), ...[...unscoped].sort()]
  const packageRules = localPatterns.map(pattern => [
    `  '${pattern}':`,
    '    access: $all',
    '    publish: $authenticated',
    '    unpublish: $authenticated',
  ].join('\n'))

  return [
    `storage: ${JSON.stringify(storageDir)}`,
    'auth:',
    '  htpasswd:',
    `    file: ${JSON.stringify(htpasswdPath)}`,
    '    max_users: 10',
    'uplinks:',
    '  npmjs:',
    '    url: https://registry.npmjs.org/',
    '    timeout: 30s',
    '    max_fails: 3',
    'packages:',
    ...packageRules,
    "  '**':",
    '    access: $all',
    '    proxy: npmjs',
    'middlewares:',
    '  audit:',
    '    enabled: false',
    'flags:',
    '  stage: true',
    'log:',
    '  type: stdout',
    '  format: pretty',
    '  level: error',
    '',
  ].join('\n')
}

/** Partition a package manifest's exports into runtime, CSS, and type-only subpaths. */
export function collectPackageExportChecks(manifest) {
  const runtimeSubpaths = []
  const cssSubpaths = []
  const typeOnlySubpaths = []
  const exportsField = manifest.exports ?? {}

  for (const [subpath, target] of Object.entries(exportsField)) {
    // Tools such as `ng add` read package.json as a file. It is not a module, so there is nothing to import.
    if (subpath === './package.json') continue
    const specifier = subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`
    if (typeof target === 'string') {
      if (target.endsWith('.css')) cssSubpaths.push({ subpath, specifier, target })
      else runtimeSubpaths.push({ subpath, specifier, target, hasTypes: false })
      continue
    }
    if (target && typeof target === 'object') {
      const runtimeTarget = target.import || target.default || target.svelte
      const hasTypes = typeof target.types === 'string'
      if (typeof runtimeTarget === 'string') {
        if (runtimeTarget.endsWith('.css')) cssSubpaths.push({ subpath, specifier, target: runtimeTarget })
        else runtimeSubpaths.push({ subpath, specifier, target: runtimeTarget, hasTypes, isSvelte: Boolean(target.svelte) })
      } else if (hasTypes) {
        typeOnlySubpaths.push({ subpath, specifier, target: target.types })
      }
    }
  }
  return { runtimeSubpaths, cssSubpaths, typeOnlySubpaths }
}

/** Validate that a published package manifest contains zero workspace: protocol ranges. */
export function assertPublishedManifestClean(manifest) {
  const leaks = findWorkspaceRanges(manifest)
  if (leaks.length) {
    throw new Error(`Published manifest contains workspace: ranges:\n${leaks.join('\n')}`)
  }
}

/** Refuse any non-localhost registry URL. */
export function assertLocalhostRegistry(registryUrl) {
  return normalizeRegistryUrl(registryUrl, { localhostOnly: true })
}

async function allocateLoopbackPort() {
  return await new Promise((resolvePort, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(err => (err ? reject(err) : resolvePort(port)))
    })
  })
}

async function waitForRegistry(registryUrl, child, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs
  let lastError = ''
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Verdaccio exited early with code ${child.exitCode}`)
    }
    try {
      const response = await fetch(`${registryUrl}/-/ping`)
      if (response.ok) return
      lastError = `HTTP ${response.status}`
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
    await new Promise(r => setTimeout(r, 150))
  }
  throw new Error(`Timed out waiting for Verdaccio at ${registryUrl}: ${lastError}`)
}

async function createVerdaccioToken(registryUrl) {
  const response = await fetch(`${registryUrl}/-/user/org.couchdb.user:rehearsal`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      _id: 'org.couchdb.user:rehearsal',
      name: 'rehearsal',
      password: 'rehearsal-throwaway-password',
      email: 'rehearsal@localhost.invalid',
      type: 'user',
    }),
  })
  if (!response.ok) {
    throw new Error(`Failed to create throwaway Verdaccio user: HTTP ${response.status} ${await response.text()}`)
  }
  const data = await response.json()
  if (!data?.token) {
    throw new Error('Verdaccio did not return an auth token for the throwaway user.')
  }
  return data.token
}

function runCommand(command, args, { cwd = repoRoot, env = process.env, label } = {}) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' })
  if (result.error || result.status !== 0) {
    const detail = [result.error?.message, result.stdout, result.stderr].filter(Boolean).join('\n').trim()
    throw new Error(`${label ?? `${command} ${args.join(' ')}`} failed (exit ${result.status}):\n${detail}`)
  }
  return result
}

function getPnpmStoreDir() {
  const result = spawnSync('pnpm', ['store', 'path'], { cwd: repoRoot, encoding: 'utf8' })
  if (result.status !== 0) return undefined
  return result.stdout.trim() || undefined
}

async function verifyPublishedRegistryMetadata(registryUrl, publicPackages) {
  for (const { manifest } of publicPackages) {
    const url = `${registryUrl}/${encodeRegistryPackageName(manifest.name)}`
    const response = await fetch(url, { headers: { accept: 'application/json' } })
    assert.equal(response.ok, true, `Expected ${manifest.name} metadata on local registry, got HTTP ${response.status}`)
    const data = await response.json()
    const publishedManifest = data.versions?.[manifest.version]
    assert.ok(publishedManifest, `Expected ${manifest.name}@${manifest.version} in local registry`)
    assertPublishedManifestClean(publishedManifest)
  }
}

/** Start a throwaway Verdaccio that keeps all of its state inside `dir`. */
async function startVerdaccio({ dir, packageNames, onSpawn }) {
  await mkdir(dir, { recursive: true })
  const port = await allocateLoopbackPort()
  const registryUrl = assertLocalhostRegistry(`http://127.0.0.1:${port}`)
  const configPath = join(dir, 'verdaccio.yaml')
  await writeFile(configPath, buildVerdaccioConfig({
    storageDir: join(dir, 'storage'),
    htpasswdPath: join(dir, 'htpasswd'),
    packageNames,
  }), { mode: 0o600 })

  let stderr = ''
  const child = spawn(join(repoRoot, 'node_modules', '.bin', 'verdaccio'), ['--config', configPath, '--listen', `127.0.0.1:${port}`], {
    cwd: dir,
    env: { ...process.env, HOME: join(dir, 'home') },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  onSpawn(child)
  child.stderr.on('data', chunk => { stderr += chunk.toString() })
  try {
    await waitForRegistry(registryUrl, child)
  } catch (error) {
    throw new Error(`${error instanceof Error ? error.message : String(error)}\nVerdaccio stderr:\n${stderr}`)
  }
  console.log(`Started throwaway Verdaccio registry at ${registryUrl}`)
  return registryUrl
}

async function stopProcess(child) {
  if (child.exitCode !== null) return
  const exited = new Promise(resolveExit => child.once('exit', resolveExit))
  child.kill('SIGTERM')
  const timer = setTimeout(() => child.kill('SIGKILL'), 3000)
  await exited
  clearTimeout(timer)
}

/** Rehearse a tagged release: stage, approve part of it, re-run the job, then approve the rest. */
async function rehearseStagedRelease({ registryUrl, tarballsDir, publicPackages, tempRoot }) {
  const authToken = await createVerdaccioToken(registryUrl)
  const npmrcPath = join(tempRoot, 'approver.npmrc')
  await writeFile(npmrcPath, `${npmrcRegistryKey(registryUrl)}=${authToken}\n`, { mode: 0o600 })
  const stageAll = () => publishTarballDirectory({
    dir: tarballsDir,
    registryUrl,
    tag: 'latest',
    access: 'public',
    authToken,
    requireAuth: true,
    localhostOnly: true,
    stage: true,
  })
  const approve = stageIds => runCommand(
    'pnpm',
    ['stage', 'approve', ...stageIds, '--registry', registryUrl, '--npmrc-auth-file', npmrcPath],
    { label: 'pnpm stage approve' },
  )
  const countLive = async () => {
    const statuses = await Promise.all(publicPackages.map(({ manifest }) =>
      lookupVersion(registryUrl, manifest.name, manifest.version, { authToken })))
    return statuses.filter(state => state === 'published').length
  }

  const { staged } = await stageAll()
  assert.equal(staged.length, publicPackages.length, 'Expected every public package to be staged')
  assert.ok(staged.every(pkg => pkg.stageId), 'Expected a stage id for every staged package')
  assert.equal(await countLive(), 0, 'Staged packages must not be installable before approval')

  const core = staged.find(pkg => pkg.name === '@umstack/core')
  assert.ok(core, 'Expected @umstack/core among the staged packages')
  approve([core.stageId])
  assert.equal(await countLive(), 1, 'Expected only the approved package to be live')

  const rerun = await stageAll()
  assert.deepEqual(rerun.skipped.map(pkg => pkg.name), ['@umstack/core'])
  assert.equal(rerun.alreadyStaged.length, publicPackages.length - 1, 'Expected the re-run to leave pending versions alone')

  approve(staged.filter(pkg => pkg !== core).map(pkg => pkg.stageId))
  assert.equal(await countLive(), publicPackages.length, 'Expected every approved package to be live')
  for (const { name, version, shasum } of staged) {
    const response = await fetch(`${registryUrl}/${encodeRegistryPackageName(name)}`)
    const metadata = await response.json()
    assert.equal(metadata.versions[version].dist.shasum, shasum, `${name}: approved bytes differ from the verified tarball`)
    assert.equal(metadata['dist-tags'].latest, version, `${name}: approval did not move the latest tag`)
  }
  console.log(`Verified staged release: ${staged.length} packages staged, partly approved, re-run, then fully approved.`)
}

async function verifyMcpBinary(binPath, cwd, env) {
  return await new Promise((resolveCheck, reject) => {
    const child = spawn(binPath, [], { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (child.exitCode === null) child.kill('SIGTERM')
      fn(value)
    }

    const timer = setTimeout(() => {
      finish(reject, new Error(`umstack-mcp timed out waiting for initialize response.\nstdout: ${stdout}\nstderr: ${stderr}`))
    }, 10000)

    child.stderr.on('data', chunk => { stderr += chunk.toString() })
    child.stdout.on('data', chunk => {
      stdout += chunk.toString()
      for (const line of stdout.split('\n')) {
        if (!line.trim()) continue
        try {
          const message = JSON.parse(line)
          if (message.id === 1 && message.result?.serverInfo?.name) {
            finish(resolveCheck, message.result.serverInfo)
            return
          }
        } catch {
          // Wait for complete JSON line
        }
      }
    })
    child.on('error', err => finish(reject, err))
    child.on('exit', code => {
      if (!settled) {
        finish(reject, new Error(`umstack-mcp exited prematurely with code ${code}.\nstdout: ${stdout}\nstderr: ${stderr}`))
      }
    })

    const request = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'umstack-rehearsal', version: '0.0.0' },
      },
    })
    child.stdin.write(`${request}\n`)
  })
}

async function verifyConsumerInstall({
  registryUrl,
  authToken,
  publicPackages,
  tempRoot,
  storeDir,
}) {
  const consumerDir = join(tempRoot, 'consumer')
  const isolatedHome = join(tempRoot, 'home')
  await mkdir(consumerDir, { recursive: true })
  await mkdir(isolatedHome, { recursive: true })

  const userConfigPath = join(tempRoot, 'consumer.npmrc')
  const npmrcLines = [
    `registry=${registryUrl}/`,
    `${npmrcRegistryKey(registryUrl)}=${authToken}`,
    'auto-install-peers=false',
    'strict-peer-dependencies=false',
  ]
  await writeFile(userConfigPath, `${npmrcLines.join('\n')}\n`, { mode: 0o600 })

  // Collect exact peer/dev dependency ranges from workspace manifests so rehearsal stays in sync.
  const devDeps = {}
  const wantedToolDeps = [
    '@remix-run/component',
    'react',
    'react-dom',
    '@types/react',
    '@types/react-dom',
    'vue',
    'svelte',
    '@sveltejs/vite-plugin-svelte',
    'solid-js',
    '@solidjs/web',
    '@angular/core',
    '@angular/common',
    '@angular/compiler',
    'jsdom',
    'vite',
    '@typescript/native',
    'typescript',
    'oxlint',
  ]
  for (const { manifest } of publicPackages) {
    for (const field of ['devDependencies', 'peerDependencies']) {
      for (const dep of wantedToolDeps) {
        if (!devDeps[dep] && manifest[field]?.[dep]) {
          devDeps[dep] = manifest[field][dep]
        }
      }
    }
  }

  const dependencies = {}
  for (const { manifest } of publicPackages) {
    dependencies[manifest.name] = manifest.version
  }

  await writeFile(
    join(consumerDir, 'package.json'),
    `${JSON.stringify({
      name: 'umstack-publish-rehearsal-consumer',
      private: true,
      type: 'module',
      dependencies,
      devDependencies: devDeps,
    }, null, 2)}\n`,
  )

  // Allow installing the freshly published localhost packages (age = 0s) in this throwaway consumer.
  await writeFile(join(consumerDir, 'pnpm-workspace.yaml'), 'minimumReleaseAge: 0\n')

  const consumerEnv = {
    ...process.env,
    HOME: isolatedHome,
    npm_config_userconfig: userConfigPath,
  }
  delete consumerEnv.NODE_AUTH_TOKEN
  delete consumerEnv.NPM_TOKEN

  const installArgs = [
    'install',
    '--ignore-workspace',
    '--no-frozen-lockfile',
    '--registry',
    registryUrl,
    '--npmrc-auth-file',
    userConfigPath,
  ]
  if (storeDir) installArgs.push('--store-dir', storeDir)

  console.log('Installing all published packages from local Verdaccio into fresh temp consumer...')
  runCommand('pnpm', installArgs, { cwd: consumerDir, env: consumerEnv, label: 'consumer pnpm install' })

  // 1. Verify installed manifests contain zero workspace: ranges and include LICENSE + README.md.
  for (const { manifest } of publicPackages) {
    const installedPkgDir = join(consumerDir, 'node_modules', ...manifest.name.split('/'))
    const installedManifest = JSON.parse(await readFile(join(installedPkgDir, 'package.json'), 'utf8'))
    assert.equal(installedManifest.version, manifest.version, `Installed version mismatch for ${manifest.name}`)
    assertPublishedManifestClean(installedManifest)
    for (const requiredFile of ['LICENSE', 'README.md']) {
      const info = await stat(join(installedPkgDir, requiredFile))
      assert.equal(info.isFile(), true, `Installed ${manifest.name} missing ${requiredFile}`)
    }
  }

  // 2. Partition all export subpaths across all installed packages.
  const allChecks = new Map()
  for (const { manifest } of publicPackages) {
    allChecks.set(manifest.name, collectPackageExportChecks(manifest))
  }

  // 3. Verify CSS subpaths + runtime ESM imports for every non-Svelte package subpath inside the consumer.
  const cssSubpaths = allChecks.get('@umstack/core')?.cssSubpaths ?? []
  const nodeOnlyPackages = new Set(['@umstack/core', '@umstack/mcp', '@umstack/oxlint-plugin'])
  const nodeImportSpecs = []
  const browserImportSpecs = []
  const svelteImportSpecs = []
  for (const [pkgName, checks] of allChecks) {
    for (const item of checks.runtimeSubpaths) {
      if (pkgName === '@umstack/svelte') {
        svelteImportSpecs.push(item.specifier)
      } else if (nodeOnlyPackages.has(pkgName)) {
        nodeImportSpecs.push(item.specifier)
      } else {
        browserImportSpecs.push(item.specifier)
      }
    }
  }

  const makeRuntimeVerifyScript = (specs, { checkCss = false, setupDom = false } = {}) => `
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
${setupDom ? `import '@angular/compiler'\nimport { JSDOM } from 'jsdom'` : ''}

${setupDom ? `
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' })
for (const key of ['window', 'document', 'HTMLElement', 'Element', 'Node', 'DocumentFragment', 'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'ResizeObserver', 'CSSStyleSheet', 'customElements', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
  if (!(key in globalThis) && key in dom.window) {
    Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true })
  }
}
if (!globalThis.matchMedia) {
  globalThis.matchMedia = () => ({ matches: false, media: '', addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
}
` : ''}

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) {
      const filePath = fileURLToPath(url)
      const info = statSync(filePath)
      assert.equal(info.isFile(), true, 'CSS target is not a file: ' + url)
      assert.ok(info.size > 0, 'CSS target is empty: ' + url)
      return { format: 'module', source: 'export default {}', shortCircuit: true }
    }
    return nextLoad(url, context)
  },
})

const cssSpecs = ${JSON.stringify(checkCss ? cssSubpaths.map(item => item.specifier) : [])}
for (const spec of cssSpecs) {
  const resolved = import.meta.resolve(spec)
  assert.ok(resolved.endsWith('.css'), 'Expected CSS file for ' + spec + ', got ' + resolved)
  const filePath = fileURLToPath(resolved)
  const info = statSync(filePath)
  assert.equal(info.isFile(), true, 'Missing CSS file for ' + spec)
  assert.ok(info.size > 0, 'Empty CSS file for ' + spec)
}

const runtimeSpecs = ${JSON.stringify(specs)}
for (const spec of runtimeSpecs) {
  const mod = await import(spec)
  assert.ok(mod && typeof mod === 'object', 'Failed to import ' + spec)
  if (spec !== '@umstack/web') {
    assert.ok(Object.keys(mod).length > 0, 'Expected at least one export from ' + spec)
  }
}

console.log(JSON.stringify({ cssVerified: cssSpecs.length, runtimeVerified: runtimeSpecs.length }))
`
  await writeFile(join(consumerDir, 'verify-node-runtime.mjs'), makeRuntimeVerifyScript(nodeImportSpecs, { checkCss: true, setupDom: false }))
  const nodeRuntimeResult = runCommand(process.execPath, ['verify-node-runtime.mjs'], {
    cwd: consumerDir,
    env: consumerEnv,
    label: 'consumer Node runtime & CSS import verification',
  })
  const nodeRuntimeSummary = JSON.parse(nodeRuntimeResult.stdout.trim())

  await writeFile(join(consumerDir, 'verify-browser-runtime.mjs'), makeRuntimeVerifyScript(browserImportSpecs, { checkCss: false, setupDom: true }))
  const browserRuntimeResult = runCommand(process.execPath, ['--conditions=browser', 'verify-browser-runtime.mjs'], {
    cwd: consumerDir,
    env: consumerEnv,
    label: 'consumer browser-adapter runtime import verification',
  })
  const browserRuntimeSummary = JSON.parse(browserRuntimeResult.stdout.trim())
  const runtimeSummary = {
    cssVerified: nodeRuntimeSummary.cssVerified,
    runtimeVerified: nodeRuntimeSummary.runtimeVerified + browserRuntimeSummary.runtimeVerified,
  }
  console.log(`Verified ${runtimeSummary.cssVerified} CSS subpaths and ${runtimeSummary.runtimeVerified} runtime subpaths via Node ESM.`)

  // 4. Verify every @umstack/svelte subpath compiles and bundles cleanly in a real Vite + Svelte 5 consumer.
  const svelteEntryLines = svelteImportSpecs.map((spec, idx) => `import * as s${idx} from ${JSON.stringify(spec)};`)
  svelteEntryLines.push(`import '@umstack/core/css';`)
  svelteEntryLines.push(`export const count = [${svelteImportSpecs.map((_, idx) => `Object.keys(s${idx}).length`).join(', ')}].reduce((a, b) => a + b, 0);`)
  await writeFile(join(consumerDir, 'verify-svelte.js'), `${svelteEntryLines.join('\n')}\n`)
  await writeFile(
    join(consumerDir, 'vite.svelte.config.mjs'),
    [
      "import { defineConfig } from 'vite'",
      "import { svelte } from '@sveltejs/vite-plugin-svelte'",
      'export default defineConfig({',
      '  plugins: [svelte()],',
      '  logLevel: "error",',
      '  build: {',
      '    outDir: "dist-svelte",',
      '    lib: { entry: "verify-svelte.js", formats: ["es"], fileName: "bundle" },',
      '    rollupOptions: { external: [] },',
      '  },',
      '})',
      '',
    ].join('\n'),
  )
  runCommand(join(consumerDir, 'node_modules', '.bin', 'vite'), ['build', '--config', 'vite.svelte.config.mjs'], {
    cwd: consumerDir,
    env: consumerEnv,
    label: 'consumer Vite + Svelte 5 bundle verification',
  })
  const svelteBundle = await stat(join(consumerDir, 'dist-svelte', 'bundle.js'))
  assert.ok(svelteBundle.size > 0, 'Expected non-empty compiled Svelte consumer bundle')
  console.log(`Verified all ${svelteImportSpecs.length} @umstack/svelte subpaths via Vite + Svelte 5 build.`)

  // 5. Verify TypeScript type resolution for EVERY subpath across core + all adapters + mcp.
  const tsLines = []
  let typeSubpathCount = 0
  for (const [pkgName, checks] of allChecks) {
    for (const item of checks.runtimeSubpaths) {
      assert.equal(item.hasTypes, true, `Expected "types" condition for ${pkgName} export ${item.subpath}`)
      tsLines.push(`import type * as t_${typeSubpathCount++} from ${JSON.stringify(item.specifier)};`)
    }
    for (const item of checks.typeOnlySubpaths) {
      tsLines.push(`import type * as t_${typeSubpathCount++} from ${JSON.stringify(item.specifier)};`)
    }
  }
  tsLines.push(`import type { ButtonVariant, SemanticColor, Size } from '@umstack/core/types';`)
  tsLines.push(`export type SmokeCheck = [ButtonVariant, SemanticColor, Size, ${Array.from({ length: typeSubpathCount }, (_, i) => `typeof t_${i}`).join(', ')}];`)
  await writeFile(join(consumerDir, 'verify-types.ts'), `${tsLines.join('\n')}\n`)
  await writeFile(
    join(consumerDir, 'tsconfig.json'),
    `${JSON.stringify({
      compilerOptions: {
        target: 'ES2023',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        lib: ['ES2023', 'DOM', 'DOM.Iterable'],
      },
      include: ['verify-types.ts'],
    }, null, 2)}\n`,
  )
  runCommand(join(consumerDir, 'node_modules', '.bin', 'tsc'), ['--noEmit'], {
    cwd: consumerDir,
    env: consumerEnv,
    label: 'consumer TypeScript declaration resolution check',
  })
  console.log(`Verified TypeScript type resolution across ${typeSubpathCount} package subpaths.`)

  // 6. Verify installed CLI bin (`library`) starts and works, and `npx <cli-pkg> list` works from the local registry.
  const libraryBin = join(consumerDir, 'node_modules', '.bin', 'library')
  const cliList = runCommand(libraryBin, ['list'], {
    cwd: consumerDir,
    env: consumerEnv,
    label: 'library CLI list',
  })
  assert.match(cliList.stdout, /counter/, 'Expected library CLI list to include counter template')
  assert.match(cliList.stdout, /toggle/, 'Expected library CLI list to include toggle template')
  const cliOutDir = join(consumerDir, 'cli-output')
  runCommand(libraryBin, ['add', 'counter', '--framework', 'react', '--output', cliOutDir], {
    cwd: consumerDir,
    env: consumerEnv,
    label: 'library CLI add counter',
  })
  const generatedTemplate = await stat(join(cliOutDir, 'counter.tsx'))
  assert.equal(generatedTemplate.isFile(), true, 'Expected library CLI to generate counter.tsx')

  const cliPkg = publicPackages.find(({ manifest }) => manifest.bin && 'library' in manifest.bin)
  assert.ok(cliPkg, 'Expected a public CLI package providing the library binary')
  const npxDir = join(tempRoot, 'npx-consumer')
  const npmCacheDir = join(tempRoot, 'npm-cache')
  await mkdir(npxDir, { recursive: true })
  await mkdir(npmCacheDir, { recursive: true })
  const npxResult = runCommand('npx', ['--yes', cliPkg.manifest.name, 'list'], {
    cwd: npxDir,
    env: {
      ...consumerEnv,
      npm_config_registry: `${registryUrl}/`,
      npm_config_cache: npmCacheDir,
      npm_config_update_notifier: 'false',
    },
    label: `npx ${cliPkg.manifest.name} list`,
  })
  assert.match(npxResult.stdout, /counter/, `Expected npx ${cliPkg.manifest.name} list to include counter template`)
  assert.match(npxResult.stdout, /toggle/, `Expected npx ${cliPkg.manifest.name} list to include toggle template`)
  console.log(`Verified \`library\` CLI binary and \`npx ${cliPkg.manifest.name} list\` from local registry.`)

  // 7. Verify installed MCP bin (`umstack-mcp`) starts and answers MCP initialize over stdio.
  const mcpBin = join(consumerDir, 'node_modules', '.bin', 'umstack-mcp')
  const serverInfo = await verifyMcpBinary(mcpBin, consumerDir, consumerEnv)
  console.log(`Verified \`umstack-mcp\` binary (serverInfo: ${serverInfo.name}@${serverInfo.version}).`)

  return {
    cssVerified: runtimeSummary.cssVerified,
    runtimeVerified: runtimeSummary.runtimeVerified,
    svelteVerified: svelteImportSpecs.length,
    typesVerified: typeSubpathCount,
    mcpServer: serverInfo,
  }
}

function parseCliArgs(argv) {
  const options = {
    skipBuild: false,
    registry: '',
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--skip-build') {
      options.skipBuild = true
    } else if (arg === '--registry') {
      const next = argv[i + 1]
      if (!next || next.startsWith('--')) throw new Error('--registry requires a localhost URL')
      options.registry = next
      i++
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }
  return options
}

export async function rehearsePublish({ skipBuild = false, registry } = {}) {
  if (registry) {
    assertLocalhostRegistry(registry)
  }

  const allPackages = await workspacePackages(new URL('../', import.meta.url))
  const publicPackages = allPackages.filter(({ manifest }) => !manifest.private)
  assert.ok(publicPackages.length > 0, 'No public workspace packages found.')

  if (!skipBuild) {
    console.log('Building workspace packages before rehearsal...')
    runCommand('pnpm', ['build'], { cwd: repoRoot, label: 'pnpm build' })
  }

  const tempRoot = await mkdtemp(join(tmpdir(), 'umstack-rehearse-'))
  await chmod(tempRoot, 0o700)
  const tarballsDir = join(tempRoot, 'tarballs')
  await mkdir(tarballsDir, { recursive: true })

  const registries = []
  const onSpawn = child => registries.push(child)
  const packageNames = publicPackages.map(({ manifest }) => manifest.name)
  const cleanup = async () => {
    await Promise.all(registries.map(stopProcess))
    await rm(tempRoot, { recursive: true, force: true })
  }

  const onSignal = signal => {
    void cleanup().finally(() => process.exit(signal === 'SIGINT' ? 130 : 143))
  }
  process.once('SIGINT', onSignal)
  process.once('SIGTERM', onSignal)

  try {
    // Pack all public workspace packages into the temp tarball directory.
    console.log(`Packing ${publicPackages.length} workspace packages...`)
    runCommand('pnpm', ['-r', '--filter', './packages/**', 'pack', '--pack-destination', tarballsDir], {
      cwd: repoRoot,
      label: 'pnpm pack workspace packages',
    })

    // Tagged releases: staged on npm, then approved by a person.
    const stagingRegistryUrl = await startVerdaccio({ dir: join(tempRoot, 'staging-registry'), packageNames, onSpawn })
    await rehearseStagedRelease({ registryUrl: stagingRegistryUrl, tarballsDir, publicPackages, tempRoot })

    // Nightlies: published directly, on a separate registry that starts empty.
    const registryUrl = registry
      ? assertLocalhostRegistry(registry)
      : await startVerdaccio({ dir: join(tempRoot, 'registry'), packageNames, onSpawn })

    const authToken = await createVerdaccioToken(registryUrl)

    // Publish all tarballs via the same publish-tarballs helper used by CI.
    const firstPublish = await publishTarballDirectory({
      dir: tarballsDir,
      registryUrl,
      tag: 'latest',
      access: 'public',
      provenance: false,
      authToken,
      requireAuth: true,
      localhostOnly: true,
    })
    assert.equal(firstPublish.published.length, publicPackages.length, 'Expected every public package to publish')

    // Re-run publish to verify safe partial-publish / idempotent re-run behavior.
    const rerunPublish = await publishTarballDirectory({
      dir: tarballsDir,
      registryUrl,
      tag: 'latest',
      access: 'public',
      provenance: false,
      authToken,
      requireAuth: true,
      localhostOnly: true,
    })
    assert.equal(rerunPublish.published.length, 0, 'Expected zero re-publishes on idempotent re-run')
    assert.equal(rerunPublish.skipped.length, publicPackages.length, 'Expected all packages skipped on re-run')
    console.log(`Verified idempotent re-run: skipped all ${rerunPublish.skipped.length} already-published packages.`)

    // Verify published metadata directly from the throwaway registry.
    await verifyPublishedRegistryMetadata(registryUrl, publicPackages)

    // Install into a fresh temp consumer and run full runtime, CSS, Svelte, type, and CLI/MCP checks.
    const storeDir = getPnpmStoreDir()
    const consumerSummary = await verifyConsumerInstall({
      registryUrl,
      authToken,
      publicPackages,
      tempRoot,
      storeDir,
    })

    console.log(
      `Rehearsal passed: ${publicPackages.length} packages published and verified ` +
      `(${consumerSummary.runtimeVerified} runtime subpaths, ${consumerSummary.svelteVerified} Svelte subpaths, ` +
      `${consumerSummary.cssVerified} CSS subpaths, ${consumerSummary.typesVerified} typed subpaths, library CLI, umstack-mcp).`,
    )
    return { packageCount: publicPackages.length, ...consumerSummary }
  } finally {
    process.removeListener('SIGINT', onSignal)
    process.removeListener('SIGTERM', onSignal)
    await cleanup()
  }
}

if (import.meta.main) {
  const options = parseCliArgs(process.argv.slice(2))
  await rehearsePublish(options)
}
