import { dirname, join, resolve } from 'node:path'
import { migrateFromHeroUI } from './codemods/from-heroui'
import { migrateFromReactAria } from './codemods/from-react-aria'
import { dependenciesOf, readJsonObject } from './files'
import { runMigrations } from './run-migrations'
import type { RunOptions } from './run-migrations'
import type { Migration } from './migrations/index'

const USAGE = 'Usage: library codemod <heroui|react-aria> [directory] [--write] [--dry-run] [--allow-dirty] [--list]'
const FILES = /\.[cm]?[jt]sx?$/

interface Codemod {
  name: string
  summary: string
  create(root: string): Migration
}

const codemods: readonly Codemod[] = [
  {
    name: 'heroui',
    summary: 'HeroUI 2 and NextUI 2 (`@heroui/*`, `@nextui-org/*`) to `@umstack/react`',
    create(root) {
      const usesVersion3 = heroUI3Finder(root)
      return {
        name: 'heroui',
        changed: '',
        summary: this.summary,
        files: FILES,
        migrate(path, source) {
          if (source.includes('@heroui/') && usesVersion3(path)) {
            return { edits: [], manual: [{ offset: Math.max(0, source.indexOf('@heroui/')), message: 'This package uses HeroUI 3, whose components work differently. The codemod knows HeroUI 2 only, so this file was left as it is.' }] }
          }
          return migrateFromHeroUI(path, source)
        },
      }
    },
  },
  {
    name: 'react-aria',
    summary: 'React Aria Components (`react-aria-components`) to `@umstack/react`',
    create() {
      return { name: 'react-aria', changed: '', summary: this.summary, files: FILES, migrate: migrateFromReactAria }
    },
  },
]

/** Reads the HeroUI version from the closest `package.json` that names it. */
function heroUI3Finder(root: string): (path: string) => boolean {
  const known = new Map<string, boolean>()
  const check = (directory: string): boolean => {
    const cached = known.get(directory)
    if (cached !== undefined) return cached
    const manifest = readJsonObject(join(directory, 'package.json'))
    const declared = manifest.kind === 'object'
      ? dependenciesOf(manifest.value, 'peerDependencies', 'devDependencies', 'dependencies').get('@heroui/react')
      : undefined
    let result = false
    if (declared !== undefined) {
      const installed = readJsonObject(join(directory, 'node_modules/@heroui/react/package.json'))
      const version = installed.kind === 'object' && typeof installed.value.version === 'string' ? installed.value.version : declared
      result = Number(/\d+/.exec(version)?.[0] ?? 2) >= 3
    } else if (dirname(directory) !== directory) {
      result = check(dirname(directory))
    }
    known.set(directory, result)
    return result
  }
  return path => check(dirname(join(root, path)))
}

function parseOptions(args: string[]): (RunOptions & { list: boolean }) | { error: string } {
  const available = `Available: ${codemods.map(item => item.name).join(', ')}`
  const options = { directory: '.', write: false, allowDirty: false, list: false }
  let dryRun = false
  const positional: string[] = []

  for (const arg of args) {
    if (arg === '--list') options.list = true
    else if (arg === '--write') options.write = true
    else if (arg === '--dry-run') dryRun = true
    else if (arg === '--allow-dirty') options.allowDirty = true
    else if (arg.startsWith('-')) return { error: `Unknown option: ${arg}` }
    else positional.push(arg)
  }
  if (options.list) return { ...options, selected: [] }

  const [name, directory = '.', ...extra] = positional
  if (extra.length > 0) return { error: 'Pass a codemod name and at most one directory.' }
  if (name === undefined) return { error: `Missing codemod name.\n${available}` }
  const found = codemods.find(item => item.name === name)
  if (!found) return { error: `Unknown codemod: ${name}\n${available}` }
  return { ...options, directory, write: options.write && !dryRun, selected: [found.create(resolve(process.cwd(), directory))] }
}

/** Runs `library codemod` and returns the process exit code. */
export function codemod(args: string[]): number {
  const parsed = parseOptions(args)
  if ('error' in parsed) {
    console.error(parsed.error)
    console.error(USAGE)
    return 1
  }
  if (parsed.list) {
    console.log('Available codemods:\n')
    for (const item of codemods) console.log(`  ${item.name}\n    ${item.summary}`)
    return 0
  }
  return runMigrations(parsed)
}
