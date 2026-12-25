import { existsSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { dependenciesOf, readJsonObject, readTextFile } from './files'

export interface InstalledPackage {
  name: string
  version: string
  /** Real folder, so links to one copy count once. */
  directory: string
  manifest: Record<string, unknown>
}

function ancestors(directory: string): string[] {
  const parent = dirname(directory)
  return parent === directory ? [directory] : [directory, ...ancestors(parent)]
}

/** Finds a package the way Node does, so hoisted and linked packages of a workspace are found too. */
export function findInstalled(from: string, name: string, folders = ancestors(from)): InstalledPackage | undefined {
  for (const directory of folders) {
    if (basename(directory) === 'node_modules') continue
    const candidate = join(directory, 'node_modules', name)
    if (!existsSync(join(candidate, 'package.json'))) continue
    const real = realpathSync(candidate)
    const manifest = readJsonObject(join(real, 'package.json'))
    if (manifest.kind !== 'object' || typeof manifest.value.version !== 'string') return undefined
    return { name, version: manifest.value.version, directory: real, manifest: manifest.value }
  }
  return undefined
}

export interface LoadedPackage extends InstalledPackage {
  /** The package that loads it, or `undefined` for the application itself. */
  loadedBy: string | undefined
}

/** Every package the application can load, found by following dependencies from its manifest. */
export function loadedPackages(root: string, manifest: Record<string, unknown>): LoadedPackage[] {
  const loaded = new Map<string, LoadedPackage>()
  const queue: { directory: string; name: string | undefined; names: Iterable<string> }[] = [{
    directory: realpathSync(root),
    name: undefined,
    names: dependenciesOf(manifest, 'peerDependencies', 'optionalDependencies', 'devDependencies', 'dependencies').keys(),
  }]
  for (let next = queue.shift(); next; next = queue.shift()) {
    for (const name of next.names) {
      const found = findInstalled(next.directory, name)
      if (!found || loaded.has(found.directory)) continue
      loaded.set(found.directory, { ...found, loadedBy: next.name })
      queue.push({
        directory: found.directory,
        name,
        names: dependenciesOf(found.manifest, 'peerDependencies', 'optionalDependencies', 'dependencies').keys(),
      })
    }
  }
  return [...loaded.values()]
}

type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun'

/** The command that adds packages, quoted where a shell would read the version range as something else. */
export function installCommand(manager: PackageManager | undefined, ...packages: string[]): string {
  const add = manager === 'npm' ? 'npm install' : `${manager ?? 'pnpm'} add`
  return `${add} ${packages.map(item => /[\^~<>| ]/.test(item) ? `'${item}'` : item).join(' ')}`
}

export interface Lockfile {
  manager: PackageManager
  /** Path of the folder that holds it. A folder above the application belongs to a workspace. */
  directory: string
  /** Versions of each `@umstack/*` package. */
  versions: Map<string, Set<string>>
}

const LOCKFILES: readonly { file: string; manager: PackageManager; entries: RegExp }[] = [
  { file: 'pnpm-lock.yaml', manager: 'pnpm', entries: /^\s+['"]?\/?(@umstack\/[a-z-]+)[@/](\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?=['"(:])/gm },
  { file: 'package-lock.json', manager: 'npm', entries: /"(?:[^"]*\/)?node_modules\/(@umstack\/[a-z-]+)": \{\s*"version": "([^"]+)"/g },
  { file: 'yarn.lock', manager: 'yarn', entries: /^"?(@umstack\/[a-z-]+)@(?!workspace:)[^\n]*:\r?\n\s+version:? "?(\d[^"\s]*)/gm },
  { file: 'bun.lock', manager: 'bun', entries: /\["(@umstack\/[a-z-]+)@(\d[^"]*)"/g },
]

/** The closest lockfile, looking up to the root of the repository. */
export function findLockfile(root: string): Lockfile | undefined {
  for (const directory of ancestors(root)) {
    for (const { file, manager, entries } of LOCKFILES) {
      const path = join(directory, file)
      if (!statSync(path, { throwIfNoEntry: false })?.isFile()) continue
      const content = readTextFile(path)
      const versions = new Map<string, Set<string>>()
      for (const [, name, version] of content.kind === 'text' ? content.text.matchAll(entries) : []) {
        if (!name || !version) continue
        const known = versions.get(name)
        if (known) known.add(version)
        else versions.set(name, new Set([version]))
      }
      return { manager, directory, versions }
    }
    if (existsSync(join(directory, '.git'))) return undefined
  }
  return undefined
}
