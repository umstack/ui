import { appendFile, stat } from 'node:fs/promises'
import { findReleaseNoteIssues } from './release-notes.mjs'
import { workspacePackages } from './workspace-packages.mjs'

const number = '(?:0|[1-9]\\d*)'
const identifier = `(?:${number}|\\d*[a-zA-Z-][a-zA-Z\\d-]*)`
const releaseTag = new RegExp(`^v(${number}\\.${number}\\.${number}(?:-${identifier}(?:\\.${identifier})*)?)$`)
const placeholderPatterns = [
  /example\.(?:com|org|net)/i,
  /\b(?:todo|change[-_]?me|placeholder)\b/i,
  /github\.com\/(?:owner|your-org|your-username)\//i,
]

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function hasPlaceholder(value) {
  return placeholderPatterns.some(pattern => pattern.test(value))
}

function validateUrlString(value, { allowGitPrefix = false } = {}) {
  if (!isNonEmptyString(value)) return false
  if (hasPlaceholder(value)) return false
  const normalized = allowGitPrefix && value.startsWith('git+') ? value.slice(4) : value
  try {
    const parsed = new URL(normalized)
    return parsed.protocol === 'https:' && parsed.hostname.length > 0
  } catch {
    return false
  }
}

function validateRepositoryField(repository) {
  if (typeof repository === 'string') return validateUrlString(repository, { allowGitPrefix: true })
  if (!repository || typeof repository !== 'object' || Array.isArray(repository)) return false
  return isNonEmptyString(repository.type) && validateUrlString(repository.url, { allowGitPrefix: true })
}

function validateBugsField(bugs) {
  if (typeof bugs === 'string') return validateUrlString(bugs)
  if (!bugs || typeof bugs !== 'object' || Array.isArray(bugs)) return false
  return validateUrlString(bugs.url)
}

function collectExportConditionOrderErrors(name, exportsField, prefix = 'exports', errors = []) {
  if (!exportsField || typeof exportsField !== 'object' || Array.isArray(exportsField)) return errors
  const keys = Object.keys(exportsField)
  const isConditionMap = keys.some(key => !key.startsWith('.'))
  if (isConditionMap && keys.includes('types') && keys[0] !== 'types') {
    errors.push(`${name}: ${prefix} must list "types" first (found: ${keys.join(', ')})`)
  }
  for (const [key, value] of Object.entries(exportsField)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      collectExportConditionOrderErrors(name, value, `${prefix}["${key}"]`, errors)
    }
  }
  return errors
}

/** Keep prereleases available for testing without replacing the stable npm tag. */
export function releaseDistTag(version) {
  return version.includes('-') ? 'next' : 'latest'
}

/** Fail before publishing if any public package differs from the release tag. */
export function validateRelease(tag, packages) {
  const version = releaseTag.exec(tag ?? '')?.[1]
  if (!version) throw new Error('Expected a release tag such as v1.2.3 or v1.2.3-rc.1 (without build metadata).')
  const publishable = packages.filter(({ manifest }) => !manifest.private)
  if (!publishable.length) throw new Error('No public packages found for this release.')
  const mismatches = publishable
    .filter(({ manifest }) => manifest.version !== version)
    .map(({ manifest }) => `${manifest.name}: ${manifest.version}`)
  if (mismatches.length) {
    throw new Error(`Release ${tag} does not match package versions:\n${mismatches.join('\n')}`)
  }
  return { version, distTag: releaseDistTag(version), packageCount: publishable.length }
}

/** Validate package.json publishing metadata without guessing repository URLs. */
export function validatePackageMetadata(packages) {
  const errors = []
  const ownerSetupIssues = []
  const publishable = packages.filter(({ manifest }) => !manifest.private)

  for (const { manifest } of publishable) {
    const name = manifest.name || '<unnamed>'
    if (!isNonEmptyString(manifest.description)) {
      errors.push(`${name}: missing non-empty "description"`)
    }
    if (!isNonEmptyString(manifest.license)) {
      errors.push(`${name}: missing non-empty "license"`)
    }
    if (!Array.isArray(manifest.keywords) || manifest.keywords.length === 0 || manifest.keywords.some(k => !isNonEmptyString(k))) {
      errors.push(`${name}: missing non-empty "keywords" array`)
    }
    if (manifest.publishConfig?.access !== 'public') {
      errors.push(`${name}: missing publishConfig.access = "public"`)
    }
    collectExportConditionOrderErrors(name, manifest.exports, 'exports', errors)

    if (!validateRepositoryField(manifest.repository)) {
      ownerSetupIssues.push(`${name}: missing valid "repository" field (required for npm provenance and GitHub Packages linking)`)
    }
    if (!validateUrlString(manifest.homepage)) {
      ownerSetupIssues.push(`${name}: missing valid https "homepage" URL`)
    }
    if (!validateBugsField(manifest.bugs)) {
      ownerSetupIssues.push(`${name}: missing valid https "bugs" URL`)
    }
  }

  return { errors, ownerSetupIssues }
}

/** Verify each public package directory contains LICENSE and README.md for tarballs. */
export async function validatePackageFiles(packages) {
  const errors = []
  const publishable = packages.filter(({ manifest }) => !manifest.private)
  for (const { directory, manifest } of publishable) {
    if (!directory) continue
    for (const fileName of ['LICENSE', 'README.md']) {
      try {
        const entry = await stat(new URL(fileName, directory))
        if (!entry.isFile()) errors.push(`${manifest.name}: ${fileName} is not a file`)
      } catch {
        errors.push(`${manifest.name}: missing ${fileName} file for tarball inclusion`)
      }
    }
  }
  return errors
}

/** Resolve the release tag from explicit CLI input, CI env, or synchronized versions in dry-run mode. */
export function resolveReleaseTag({ cliTag, envTag, dryRun, packages }) {
  if (isNonEmptyString(cliTag)) return cliTag.trim()
  if (isNonEmptyString(envTag)) return envTag.trim()
  if (dryRun) {
    const firstPublic = packages.find(({ manifest }) => !manifest.private)
    if (firstPublic && isNonEmptyString(firstPublic.manifest.version)) {
      return `v${firstPublic.manifest.version}`
    }
  }
  return ''
}

function parseArgs(argv) {
  let dryRun = process.env.DRY_RUN === 'true'
  let metadataOnly = false
  let tag = ''
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--metadata-only') {
      metadataOnly = true
    } else if (arg === '--tag') {
      const next = argv[i + 1]
      if (!next || next.startsWith('--')) throw new Error('--tag requires a value such as v1.2.3')
      tag = next
      i++
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }
  return { dryRun, metadataOnly, tag }
}

if (import.meta.main) {
  const { dryRun, metadataOnly, tag: cliTag } = parseArgs(process.argv.slice(2))
  const packages = await workspacePackages()
  let release = null
  if (!metadataOnly) {
    const tag = resolveReleaseTag({ cliTag, envTag: process.env.GITHUB_REF_NAME, dryRun, packages })
    release = validateRelease(tag, packages)
  }
  const { errors: metadataErrors, ownerSetupIssues } = validatePackageMetadata(packages)
  const fileErrors = await validatePackageFiles(packages)
  const hardErrors = [...metadataErrors, ...fileErrors]

  if (hardErrors.length) {
    throw new Error(`Package release metadata validation failed:\n${hardErrors.join('\n')}`)
  }

  const noteIssues = release ? await findReleaseNoteIssues(release.version) : []
  if (noteIssues.length) {
    const message = `Release notes are not ready:\n${noteIssues.join('\n')}`
    if (!dryRun) throw new Error(message)
    console.warn(`[DRY RUN WARNING] ${message}`)
  }

  if (ownerSetupIssues.length) {
    const guidance = [
      'Owner setup required: configure the real GitHub repository URL in packages/*/package.json',
      '(repository, homepage, bugs) once the Git remote exists. See docs/publishing.md.',
      ...ownerSetupIssues,
    ].join('\n')
    if (dryRun) {
      console.warn(`[DRY RUN WARNING] ${guidance}`)
    } else {
      throw new Error(guidance)
    }
  }

  if (release) {
    console.log(`Validated ${release.packageCount} packages for ${release.version} (${release.distTag}${dryRun ? ', dry-run' : ''}).`)
    if (process.env.GITHUB_OUTPUT) {
      await appendFile(process.env.GITHUB_OUTPUT, `dist-tag=${release.distTag}\nversion=${release.version}\n`)
    }
  } else {
    const count = packages.filter(({ manifest }) => !manifest.private).length
    console.log(`Validated release metadata for ${count} public packages${dryRun ? ' (dry-run)' : ''}.`)
  }
}
