import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { cliCatalog } from './catalog'
import { listProjectFiles, readUtf8File } from './files'

const USAGE = 'Usage: library doctor [directory] [--json]'

const ADAPTER_PACKAGES = [
  '@umstack/web',
  '@umstack/remix',
  '@umstack/react',
  '@umstack/vue',
  '@umstack/svelte',
  '@umstack/solid',
  '@umstack/angular',
]

const STYLE_FILE_PATTERN = /\.(?:[cm]?[jt]sx?|css|scss|less|html|vue|svelte)$/

export type DiagnosticLevel = 'pass' | 'warn' | 'error'

export interface DoctorCheck {
  id: string
  level: DiagnosticLevel
  title: string
  detail: string
  fix?: string
}

export interface DoctorReport {
  directory: string
  ok: boolean
  packages: Record<string, { declared?: string; installed?: string }>
  checks: DoctorCheck[]
}

interface ParsedManifest {
  name?: string
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  optionalDependencies?: Record<string, string>
}

interface DoctorOptions {
  directory: string
  json: boolean
}

function parseOptions(args: string[]): DoctorOptions | { error: string } {
  let directory = '.'
  let hasDirectory = false
  let json = false

  for (const arg of args) {
    if (arg === '--json') {
      json = true
    } else if (arg.startsWith('-')) {
      return { error: `Unknown option: ${arg}` }
    } else if (hasDirectory) {
      return { error: 'Pass one directory at a time.' }
    } else {
      directory = arg
      hasDirectory = true
    }
  }
  return { directory, json }
}

function allDependencies(manifest: ParsedManifest): Map<string, string> {
  const deps = new Map<string, string>()
  for (const section of [manifest.optionalDependencies, manifest.peerDependencies, manifest.devDependencies, manifest.dependencies]) {
    if (!section) continue
    for (const [name, version] of Object.entries(section)) {
      if (typeof version === 'string') deps.set(name, version)
    }
  }
  return deps
}

function parseSemver(spec: string): [number, number, number] | undefined {
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(spec)
  if (!match) return undefined
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function compareSemver(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i++) {
    const diff = a[i]! - b[i]!
    if (diff !== 0) return diff
  }
  return 0
}

function normalizeDeclaredVersion(spec: string): string {
  const trimmed = spec.trim()
  if (trimmed.startsWith('workspace:')) return trimmed
  const parsed = parseSemver(trimmed)
  return parsed ? parsed.join('.') : trimmed
}

function readInstalledVersion(root: string, pkgName: string): string | undefined {
  const manifestPath = join(root, 'node_modules', ...pkgName.split('/'), 'package.json')
  if (!existsSync(manifestPath)) return undefined
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as { version?: unknown }
    return typeof parsed.version === 'string' ? parsed.version : undefined
  } catch {
    return undefined
  }
}

function collectNodeModulesCopies(root: string): Map<string, Map<string, string[]>> {
  const found = new Map<string, Map<string, string[]>>()
  const nodeModules = join(root, 'node_modules')
  if (!statSync(nodeModules, { throwIfNoEntry: false })?.isDirectory()) return found

  const record = (name: string, version: string, location: string) => {
    let versions = found.get(name)
    if (!versions) {
      versions = new Map()
      found.set(name, versions)
    }
    let paths = versions.get(version)
    if (!paths) {
      paths = []
      versions.set(version, paths)
    }
    paths.push(location)
  }

  const scanScope = (scopeDir: string) => {
    if (!statSync(scopeDir, { throwIfNoEntry: false })?.isDirectory()) return
    for (const entry of readdirSync(scopeDir, { withFileTypes: true })) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
      const pkgDir = join(scopeDir, entry.name)
      const manifestPath = join(pkgDir, 'package.json')
      if (!existsSync(manifestPath)) continue
      try {
        const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as { name?: unknown; version?: unknown }
        if (typeof parsed.name === 'string' && parsed.name.startsWith('@umstack/') && typeof parsed.version === 'string') {
          record(parsed.name, parsed.version, relative(root, pkgDir).split(sep).join('/'))
        }
      } catch {
        // Ignore unreadable nested manifests.
      }
    }
  }

  const walkNested = (dir: string, depth: number) => {
    if (depth > 4) return
    scanScope(join(dir, '@umstack'))
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      if (entry.name === '.pnpm') {
        const pnpmDir = join(dir, '.pnpm')
        for (const storeEntry of readdirSync(pnpmDir, { withFileTypes: true })) {
          if (!storeEntry.isDirectory() || !storeEntry.name.startsWith('@umstack+')) continue
          scanScope(join(pnpmDir, storeEntry.name, 'node_modules', '@umstack'))
        }
        continue
      }
      if (entry.name.startsWith('.')) continue
      if (entry.name.startsWith('@')) {
        if (entry.name === '@umstack') continue
        const scopedDir = join(dir, entry.name)
        for (const sub of readdirSync(scopedDir, { withFileTypes: true })) {
          if (!sub.isDirectory()) continue
          const nested = join(scopedDir, sub.name, 'node_modules')
          if (statSync(nested, { throwIfNoEntry: false })?.isDirectory()) walkNested(nested, depth + 1)
        }
        continue
      }
      const nested = join(dir, entry.name, 'node_modules')
      if (statSync(nested, { throwIfNoEntry: false })?.isDirectory()) walkNested(nested, depth + 1)
    }
  }

  walkNested(nodeModules, 0)
  return found
}

function collectLockfileCopies(root: string): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>()
  const record = (name: string, version: string) => {
    let set = found.get(name)
    if (!set) {
      set = new Set()
      found.set(name, set)
    }
    set.add(version)
  }

  const pnpmLock = join(root, 'pnpm-lock.yaml')
  if (existsSync(pnpmLock)) {
    const content = readFileSync(pnpmLock, 'utf8')
    for (const match of content.matchAll(/['"]?\/?(@umstack\/[a-z-]+)@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)['"(:]/g)) {
      const [, name, version] = match
      if (name && version) record(name, version)
    }
  }

  const npmLock = join(root, 'package-lock.json')
  if (existsSync(npmLock)) {
    try {
      const parsed = JSON.parse(readFileSync(npmLock, 'utf8')) as { packages?: Record<string, { version?: string }> }
      for (const [key, entry] of Object.entries(parsed.packages ?? {})) {
        const match = /node_modules\/(@umstack\/[a-z-]+)$/.exec(key)
        if (match?.[1] && typeof entry?.version === 'string') record(match[1], entry.version)
      }
    } catch {
      // Ignore invalid lockfile JSON.
    }
  }

  return found
}

interface StyleScanResult {
  hasCoreCss: boolean
  hasWebAutoCss: boolean
  matchedFiles: string[]
}

function scanStyles(root: string): StyleScanResult {
  const files = listProjectFiles(root).filter(path => STYLE_FILE_PATTERN.test(path))
  const matchedFiles: string[] = []
  let hasCoreCss = false
  let hasWebAutoCss = false

  for (const path of files) {
    const text = readUtf8File(join(root, path))
    if (!text) continue
    const importsCoreCss = /@umstack\/core\/(?:css(?:\/(?:index\.css|theme(?:\.css)?))?|dist\/index\.css)['"]/.test(text)
    const importsWebRoot = /(?:import\s+['"]@umstack\/web['"]|from\s+['"]@umstack\/web['"])/.test(text)
    if (importsCoreCss) {
      hasCoreCss = true
      matchedFiles.push(path)
    } else if (importsWebRoot) {
      hasWebAutoCss = true
      matchedFiles.push(path)
    }
  }

  return { hasCoreCss, hasWebAutoCss, matchedFiles }
}

export function diagnoseProject(root: string): DoctorReport {
  const checks: DoctorCheck[] = []
  const packages: Record<string, { declared?: string; installed?: string }> = {}
  const manifestPath = join(root, 'package.json')

  if (!existsSync(manifestPath)) {
    checks.push({
      id: 'manifest',
      level: 'error',
      title: 'Missing package.json',
      detail: `No package.json found in ${root}.`,
      fix: 'Run this command from your application root directory.',
    })
    return { directory: root, ok: false, packages, checks }
  }

  let manifest: ParsedManifest
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as ParsedManifest
  } catch (error) {
    checks.push({
      id: 'manifest',
      level: 'error',
      title: 'Invalid package.json',
      detail: `Could not parse package.json: ${error instanceof Error ? error.message : String(error)}`,
      fix: 'Fix the JSON syntax in package.json and run doctor again.',
    })
    return { directory: root, ok: false, packages, checks }
  }

  const deps = allDependencies(manifest)
  const umstackDeclared = [...deps.entries()].filter(([name]) => name.startsWith('@umstack/')).sort(([a], [b]) => a.localeCompare(b))
  const installedAdapters = ADAPTER_PACKAGES.filter(name => deps.has(name) || readInstalledVersion(root, name) !== undefined)

  for (const [name, declared] of umstackDeclared) {
    packages[name] = { declared, installed: readInstalledVersion(root, name) }
  }
  for (const name of installedAdapters) {
    if (!packages[name]) packages[name] = { installed: readInstalledVersion(root, name) }
  }
  const coreInstalled = readInstalledVersion(root, '@umstack/core')
  if (!packages['@umstack/core'] && coreInstalled) {
    packages['@umstack/core'] = { installed: coreInstalled }
  }

  // 1. Check whether any umstack package is installed
  if (Object.keys(packages).length === 0) {
    checks.push({
      id: 'packages',
      level: 'warn',
      title: 'No @umstack/* packages found',
      detail: 'package.json does not declare any @umstack/* package.',
      fix: 'Install an adapter and core, for example: pnpm add @umstack/core @umstack/react',
    })
  } else {
    checks.push({
      id: 'packages',
      level: 'pass',
      title: 'Found umstack packages',
      detail: Object.entries(packages)
        .map(([name, info]) => `${name}@${info.installed ?? info.declared ?? 'unknown'}`)
        .join(', '),
    })
  }

  // 2. Check @umstack/core presence when an adapter is installed
  const needsCore = installedAdapters.length > 0
  if (needsCore && !packages['@umstack/core']) {
    checks.push({
      id: 'core-missing',
      level: 'error',
      title: 'Missing @umstack/core',
      detail: `Installed ${installedAdapters.join(', ')} without @umstack/core.`,
      fix: 'Install @umstack/core at the same version as your adapter.',
    })
  }

  // 3. Check lockstep version alignment between @umstack/core and adapters
  const versionedCoreAndAdapters = Object.entries(packages).filter(([name]) =>
    name === '@umstack/core' || ADAPTER_PACKAGES.includes(name),
  )
  const declaredVersions = new Map<string, string[]>()
  const installedVersions = new Map<string, string[]>()
  for (const [name, info] of versionedCoreAndAdapters) {
    if (info.declared) {
      const normalized = normalizeDeclaredVersion(info.declared)
      const list = declaredVersions.get(normalized) ?? []
      list.push(`${name} (${info.declared})`)
      declaredVersions.set(normalized, list)
    }
    if (info.installed) {
      const list = installedVersions.get(info.installed) ?? []
      list.push(`${name}@${info.installed}`)
      installedVersions.set(info.installed, list)
    }
  }
  if (declaredVersions.size > 1) {
    checks.push({
      id: 'version-alignment',
      level: 'error',
      title: 'Mismatched @umstack/* declared versions',
      detail: [...declaredVersions.entries()].map(([version, list]) => `${version}: ${list.join(', ')}`).join('; '),
      fix: 'Keep @umstack/core and all @umstack/* adapters on the same version.',
    })
  } else if (installedVersions.size > 1) {
    checks.push({
      id: 'version-alignment',
      level: 'error',
      title: 'Mismatched @umstack/* installed versions',
      detail: [...installedVersions.entries()].map(([version, list]) => `${version}: ${list.join(', ')}`).join('; '),
      fix: 'Reinstall so node_modules/@umstack/* packages share one version.',
    })
  } else if (versionedCoreAndAdapters.length > 0) {
    checks.push({
      id: 'version-alignment',
      level: 'pass',
      title: 'umstack versions aligned',
      detail: 'Core and adapter versions match.',
    })
  }

  // 4. Check required framework peer dependencies & minimum versions
  for (const adapter of installedAdapters) {
    const metadata = cliCatalog.packages[adapter]
    if (!metadata) continue
    for (const [peerName, requiredRange] of Object.entries(metadata.peerDependencies)) {
      if (peerName === '@umstack/core') continue
      const declared = deps.get(peerName)
      const installed = readInstalledVersion(root, peerName)
      if (!declared && !installed) {
        checks.push({
          id: `peer-${peerName}`,
          level: 'error',
          title: `Missing peer dependency ${peerName}`,
          detail: `${adapter} requires ${peerName} ${requiredRange}.`,
          fix: `Install ${peerName}: pnpm add '${peerName}@${requiredRange}'`,
        })
        continue
      }
      const minVersion = parseSemver(requiredRange)
      const actualSpec = installed ?? declared ?? ''
      const actualVersion = parseSemver(actualSpec)
      if (minVersion && actualVersion && compareSemver(actualVersion, minVersion) < 0) {
        checks.push({
          id: `peer-${peerName}`,
          level: 'error',
          title: `Outdated peer dependency ${peerName}`,
          detail: `Found ${peerName}@${actualSpec}, but ${adapter} requires ${requiredRange}.`,
          fix: `Upgrade ${peerName} to ${requiredRange}.`,
        })
      }
    }
  }

  // React & React-DOM alignment
  const reactVer = readInstalledVersion(root, 'react') ?? deps.get('react')
  const reactDomVer = readInstalledVersion(root, 'react-dom') ?? deps.get('react-dom')
  if (reactVer && reactDomVer && normalizeDeclaredVersion(reactVer) !== normalizeDeclaredVersion(reactDomVer)) {
    checks.push({
      id: 'react-pair-mismatch',
      level: 'error',
      title: 'react and react-dom versions differ',
      detail: `react is ${reactVer} while react-dom is ${reactDomVer}.`,
      fix: 'Keep react and react-dom on the exact same release.',
    })
  }

  // Remix is not React
  if (installedAdapters.includes('@umstack/remix') && (deps.has('react') || deps.has('@umstack/react'))) {
    checks.push({
      id: 'remix-not-react',
      level: 'warn',
      title: 'Remix 3 paired with React in one package',
      detail: '@umstack/remix uses @remix-run/component, not React. Mixing both in one package can cause JSX runtime conflicts.',
      fix: 'Keep Remix 3 and React in separate packages or separate TypeScript/JSX configs.',
    })
  }

  // 5. Check duplicate / double @umstack/* packages in node_modules and lockfiles
  const nodeModulesCopies = collectNodeModulesCopies(root)
  const lockfileCopies = collectLockfileCopies(root)
  const duplicates: string[] = []
  for (const [name, versionMap] of nodeModulesCopies) {
    if (versionMap.size > 1) {
      const details = [...versionMap.entries()].map(([version, locations]) => `${version} (${locations.join(', ')})`).join('; ')
      duplicates.push(`${name} in node_modules: ${details}`)
    }
  }
  for (const [name, versions] of lockfileCopies) {
    if (versions.size > 1 && !(nodeModulesCopies.get(name)?.size && nodeModulesCopies.get(name)!.size > 1)) {
      duplicates.push(`${name} in lockfile: ${[...versions].sort().join(', ')}`)
    }
  }
  if (duplicates.length > 0) {
    checks.push({
      id: 'duplicate-packages',
      level: 'error',
      title: 'Duplicate @umstack/* packages detected',
      detail: duplicates.join(' | '),
      fix: 'Align all @umstack/* ranges to one version and run pnpm dedupe (or reinstall).',
    })
  } else {
    checks.push({
      id: 'duplicate-packages',
      level: 'pass',
      title: 'No duplicate @umstack/* packages',
      detail: 'No double installations found in node_modules or lockfiles.',
    })
  }

  // 6. Check missing shared styles
  if (installedAdapters.length > 0 || packages['@umstack/core']) {
    const styles = scanStyles(root)
    const onlyWeb = installedAdapters.length === 1 && installedAdapters[0] === '@umstack/web'
    if (styles.hasCoreCss) {
      checks.push({
        id: 'styles',
        level: 'pass',
        title: 'Shared styles loaded',
        detail: `Found @umstack/core/css import in ${styles.matchedFiles.slice(0, 3).join(', ')}.`,
      })
    } else if (onlyWeb && styles.hasWebAutoCss) {
      checks.push({
        id: 'styles',
        level: 'pass',
        title: 'Shared styles loaded via @umstack/web',
        detail: `Found @umstack/web root import in ${styles.matchedFiles.slice(0, 3).join(', ')}.`,
      })
    } else {
      checks.push({
        id: 'styles',
        level: 'error',
        title: 'Missing @umstack/core/css import',
        detail: 'No import of "@umstack/core/css" (or "@umstack/web") was found in project source or stylesheets.',
        fix: "Run `library init --write` or add `import '@umstack/core/css'` to your application entry.",
      })
    }
  }

  const ok = !checks.some(check => check.level === 'error')
  return { directory: root, ok, packages, checks }
}

/** Runs `library doctor` and returns the process exit code (0 when healthy, 1 on errors). */
export function doctor(args: string[]): number {
  const parsed = parseOptions(args)
  if ('error' in parsed) {
    console.error(parsed.error)
    console.error(USAGE)
    return 1
  }

  const root = resolve(process.cwd(), parsed.directory)
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(`Not a directory: ${parsed.directory}`)
    return 1
  }

  const report = diagnoseProject(root)
  if (parsed.json) {
    console.log(JSON.stringify(report, null, 2))
    return report.ok ? 0 : 1
  }

  const tag = { pass: 'PASS', warn: 'WARN', error: 'FAIL' } as const
  console.log(`umstack doctor — ${report.directory}\n`)
  for (const check of report.checks) {
    console.log(`[${tag[check.level]}] ${check.title}`)
    console.log(`       ${check.detail}`)
    if (check.fix) console.log(`       Fix: ${check.fix}`)
  }

  const errors = report.checks.filter(c => c.level === 'error').length
  const warnings = report.checks.filter(c => c.level === 'warn').length
  console.log('')
  if (errors === 0 && warnings === 0) {
    console.log('All checks passed.')
  } else {
    console.log(`Summary: ${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}.`)
  }
  return report.ok ? 0 : 1
}
