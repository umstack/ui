import { existsSync, realpathSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { ADAPTERS } from './adapters'
import { cliCatalog } from './catalog'
import { dependenciesOf, readJsonObject } from './files'
import { findInstalled, findLockfile, installCommand, loadedPackages } from './installed'
import type { LoadedPackage, Lockfile } from './installed'
import { findStyleImports } from './styles'
import { overlap, printableRequest, satisfies } from './versions'

const USAGE = 'Usage: library doctor [directory] [--json]'

const ADAPTER_PACKAGES = ADAPTERS.map(id => `@umstack/${id}`)
/** Packages that run in the application and must share one version. Tools such as the CLI may differ. */
const RUNTIME_PACKAGES = new Set(['@umstack/core', ...ADAPTER_PACKAGES])

type CheckLevel = 'pass' | 'warn' | 'error'

interface DoctorCheck {
  id: string
  level: CheckLevel
  title: string
  detail: string
  fix?: string
}

interface PackageVersions {
  declared?: string
  installed?: string
}

interface DoctorReport {
  directory: string
  ok: boolean
  packages: Record<string, PackageVersions>
  checks: DoctorCheck[]
}

/** What the checks read about the application. */
interface Project {
  root: string
  declared: Map<string, string>
  packages: Record<string, PackageVersions>
  adapters: string[]
  loaded: LoadedPackage[]
  lockfile: Lockfile | undefined
}

function parseOptions(args: string[]): { directory: string; json: boolean } | { error: string } {
  let directory: string | undefined
  let json = false
  for (const arg of args) {
    if (arg === '--json') json = true
    else if (arg.startsWith('-')) return { error: `Unknown option: ${arg}` }
    else if (directory !== undefined) return { error: 'Pass one directory at a time.' }
    else directory = arg
  }
  return { directory: directory ?? '.', json }
}

function readProject(root: string, manifest: Record<string, unknown>): Project {
  const declared = dependenciesOf(manifest, 'optionalDependencies', 'peerDependencies', 'devDependencies', 'dependencies')
  const packages: Record<string, PackageVersions> = {}
  for (const name of new Set([...declared.keys(), ...RUNTIME_PACKAGES])) {
    if (!name.startsWith('@umstack/')) continue
    const request = declared.get(name)
    const installed = findInstalled(root, name)?.version
    if (request === undefined && (installed === undefined || declared.size === 0)) continue
    packages[name] = { declared: request && printableRequest(request), installed }
  }
  // A package that only a neighbour in the workspace uses is not part of this application.
  const loaded = loadedPackages(root, manifest)
  for (const name of Object.keys(packages)) {
    if (!declared.has(name) && !loaded.some(item => item.name === name)) delete packages[name]
  }
  return {
    root,
    declared,
    packages,
    adapters: ADAPTER_PACKAGES.filter(name => name in packages),
    loaded,
    lockfile: findLockfile(root),
  }
}

function checkPackages({ root, packages, lockfile }: Project, manifest: Record<string, unknown>): DoctorCheck {
  const found = Object.entries(packages)
  if (found.length > 0) {
    return {
      id: 'packages',
      level: 'pass',
      title: 'Found umstack packages',
      detail: found.map(([name, info]) => `${name}@${info.installed ?? `${info.declared} (not installed)`}`).join(', '),
    }
  }
  if ('workspaces' in manifest || existsSync(join(root, 'pnpm-workspace.yaml'))) {
    return {
      id: 'packages',
      level: 'warn',
      title: 'This is a workspace root without @umstack/* packages',
      detail: 'The applications inside it have their own package.json.',
      fix: 'Run the check on one application, for example: library doctor apps/web',
    }
  }
  return {
    id: 'packages',
    level: 'warn',
    title: 'No @umstack/* packages found',
    detail: 'package.json does not name any @umstack/* package.',
    fix: `Install core and one adapter, for example: ${installCommand(lockfile?.manager, '@umstack/core', '@umstack/react')}`,
  }
}

function checkVersions({ packages, declared }: Project): DoctorCheck[] {
  const runtime = Object.entries(packages).filter(([name]) => RUNTIME_PACKAGES.has(name))
  if (runtime.length === 0) return []
  const installed = runtime.every(([, info]) => info.installed !== undefined)
  const differ = installed
    ? new Set(runtime.map(([, info]) => info.installed)).size > 1
    : runtime.some(([a], i) => runtime.slice(i + 1).some(([b]) => overlap(declared.get(a) ?? '', declared.get(b) ?? '') === false))
  if (!differ) {
    return [{ id: 'version-alignment', level: 'pass', title: 'umstack versions match', detail: 'Core and the adapters use one version.' }]
  }
  return [{
    id: 'version-alignment',
    level: 'error',
    title: 'Core and adapter versions differ',
    detail: runtime.map(([name, info]) => `${name}@${installed ? info.installed : info.declared ?? info.installed}`).join(', '),
    fix: 'Give @umstack/core and every adapter the same version, then install again.',
  }]
}

function checkPeers({ root, adapters, declared, lockfile }: Project): DoctorCheck[] {
  const checks: DoctorCheck[] = []
  for (const adapter of adapters) {
    for (const [peer, range] of Object.entries(cliCatalog.packages[adapter]?.peerDependencies ?? {})) {
      const installed = findInstalled(root, peer)?.version
      const request = declared.get(peer)
      if (installed === undefined && request === undefined) {
        checks.push({
          id: `peer-${peer}`,
          level: 'error',
          title: `Missing ${peer}`,
          detail: `${adapter} needs ${peer} ${range}.`,
          fix: installCommand(lockfile?.manager, `${peer}@${range}`),
        })
        continue
      }
      const fits = installed !== undefined ? satisfies(installed, range) : overlap(request!, range)
      if (fits !== false) continue
      checks.push({
        id: `peer-${peer}`,
        level: 'error',
        title: `Wrong version of ${peer}`,
        detail: `Found ${peer}@${installed ?? printableRequest(request!)}, but ${adapter} needs ${range}.`,
        fix: installCommand(lockfile?.manager, `${peer}@${range}`),
      })
    }
  }
  return checks
}

function checkFrameworks({ root, adapters, declared }: Project): DoctorCheck[] {
  const checks: DoctorCheck[] = []
  if (adapters.includes('@umstack/react')) {
    const [react, dom] = ['react', 'react-dom'].map(name => findInstalled(root, name)?.version)
    const requests = [declared.get('react'), declared.get('react-dom')] as const
    const differ = react !== undefined && dom !== undefined
      ? react !== dom
      : requests[0] !== undefined && requests[1] !== undefined && overlap(requests[0], requests[1]) === false
    if (differ) {
      checks.push({
        id: 'react-pair-mismatch',
        level: 'error',
        title: 'react and react-dom versions differ',
        detail: `react is ${react ?? printableRequest(requests[0]!)}, react-dom is ${dom ?? printableRequest(requests[1]!)}.`,
        fix: 'Give react and react-dom the same version.',
      })
    }
  }
  if (adapters.includes('@umstack/remix') && (declared.has('react') || adapters.includes('@umstack/react'))) {
    checks.push({
      id: 'remix-not-react',
      level: 'warn',
      title: 'Remix 3 and React in one package',
      detail: '@umstack/remix uses @remix-run/component, not React. One package can have only one default JSX runtime.',
      fix: 'Keep them in separate packages, or give each its own TypeScript JSX settings.',
    })
  }
  return checks
}

function checkDuplicates({ root, loaded, lockfile, packages }: Project): DoctorCheck[] {
  const real = realpathSync(root)
  const copies = loaded.filter(item => RUNTIME_PACKAGES.has(item.name))
  const several = [...RUNTIME_PACKAGES]
    .map(name => [name, copies.filter(item => item.name === name)] as const)
    .filter(([, items]) => items.length > 1)
  if (several.length > 0) {
    const versionsDiffer = several.some(([, items]) => new Set(items.map(item => item.version)).size > 1)
    return [{
      id: 'duplicate-packages',
      level: versionsDiffer ? 'error' : 'warn',
      title: versionsDiffer ? 'The application loads several versions of umstack' : 'The application loads umstack more than once',
      detail: several.map(([name, items]) => `${name}: ${items.map(item =>
        `${item.version} for ${item.loadedBy ?? 'the application'} (${relative(real, item.directory).split(sep).join('/')})`).join('; ')}`).join(' | '),
      fix: versionsDiffer
        ? 'Ask for one version everywhere and install again.'
        : 'Give the packages above the same peer versions, such as one version of react, and install again.',
    }]
  }
  // The installed packages are the better evidence, so the lockfile only counts without them.
  const inLockfile = copies.length > 0 ? [] : [...lockfile?.versions ?? []].filter(([, versions]) => versions.size > 1)
  if (inLockfile.length > 0) {
    const shared = resolve(lockfile!.directory) !== resolve(root)
    return [{
      id: 'duplicate-packages',
      level: shared ? 'warn' : 'error',
      title: 'The lockfile holds several versions of umstack',
      detail: inLockfile.map(([name, versions]) => `${name}: ${[...versions].sort().join(', ')}`).join(' | '),
      fix: shared
        ? 'Other applications in the workspace may need them. Install the packages and run doctor again for a sure answer.'
        : 'Ask for one version everywhere and install again.',
    }]
  }
  if (Object.keys(packages).length === 0) return []
  return copies.length > 0 || lockfile
    ? [{ id: 'duplicate-packages', level: 'pass', title: 'Each umstack package is there once', detail: copies.length > 0 ? 'Checked the installed packages.' : `Checked the ${lockfile!.manager} lockfile.` }]
    : [{ id: 'duplicate-packages', level: 'warn', title: 'Could not look for double packages', detail: 'The packages are not installed and there is no lockfile.', fix: 'Install the packages and run doctor again.' }]
}

function checkStyles({ root, adapters, loaded }: Project): DoctorCheck[] {
  if (adapters.length === 0) return []
  const styles = findStyleImports(root)
  if (styles.core.length > 0) {
    return [{ id: 'styles', level: 'pass', title: 'Shared styles are loaded', detail: `@umstack/core/css is imported in ${styles.core.slice(0, 3).join(', ')}.` }]
  }
  if (styles.web.length > 0) {
    return [{ id: 'styles', level: 'pass', title: 'Shared styles are loaded by @umstack/web', detail: `@umstack/web is imported in ${styles.web.slice(0, 3).join(', ')}.` }]
  }
  // Packages of the same workspace are linked, not copied, and one of them may load the styles.
  const linked = loaded.find(item => !item.directory.split(sep).includes('node_modules') && findStyleImports(item.directory).core.length > 0)
  if (linked) {
    return [{ id: 'styles', level: 'pass', title: 'Shared styles are loaded', detail: `@umstack/core/css is imported in the workspace package ${linked.name}.` }]
  }
  return [{
    id: 'styles',
    level: 'error',
    title: 'The shared styles are not loaded',
    detail: 'No file of the project imports "@umstack/core/css".',
    fix: "Run `library init`, or add `import '@umstack/core/css'` to the first file of the application.",
  }]
}

function diagnose(root: string, directory: string): DoctorReport {
  const manifest = readJsonObject(join(root, 'package.json'))
  if (manifest.kind !== 'object') {
    const check: DoctorCheck = manifest.kind === 'missing'
      ? { id: 'manifest', level: 'error', title: 'Missing package.json', detail: `There is no package.json in ${directory}.`, fix: 'Run doctor in the folder of the application.' }
      : { id: 'manifest', level: 'error', title: 'package.json cannot be read', detail: manifest.reason, fix: 'Repair package.json and run doctor again.' }
    return { directory, ok: false, packages: {}, checks: [check] }
  }

  const project = readProject(root, manifest.value)
  const checks = [checkPackages(project, manifest.value)]
  if (project.adapters.length > 0 && !project.packages['@umstack/core']) {
    checks.push({
      id: 'core-missing',
      level: 'error',
      title: 'Missing @umstack/core',
      detail: `${project.adapters.join(', ')} is there without @umstack/core, which holds the shared styles.`,
      fix: installCommand(project.lockfile?.manager, '@umstack/core'),
    })
  }
  checks.push(
    ...checkVersions(project),
    ...checkPeers(project),
    ...checkFrameworks(project),
    ...checkDuplicates(project),
    ...checkStyles(project),
  )
  return { directory, ok: !checks.some(check => check.level === 'error'), packages: project.packages, checks }
}

/** Runs `library doctor` and returns the process exit code: 1 when a check found an error. */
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

  const report = diagnose(root, parsed.directory)
  if (parsed.json) {
    console.log(JSON.stringify(report, null, 2))
    return report.ok ? 0 : 1
  }

  const tag = { pass: 'PASS', warn: 'WARN', error: 'FAIL' } as const
  console.log(`umstack doctor: ${report.directory}\n`)
  for (const check of report.checks) {
    console.log(`[${tag[check.level]}] ${check.title}`)
    console.log(`       ${check.detail}`)
    if (check.fix) console.log(`       Fix: ${check.fix}`)
  }
  const errors = report.checks.filter(check => check.level === 'error').length
  const warnings = report.checks.filter(check => check.level === 'warn').length
  console.log('')
  console.log(errors + warnings === 0 ? 'All checks passed.' : `${errors} to fix, ${warnings} to look at.`)
  return report.ok ? 0 : 1
}
