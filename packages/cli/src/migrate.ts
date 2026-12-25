import { spawnSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { applyEdits, describeEdits, lineAt } from './edits'
import { fromHeroUI } from './codemods/from-heroui'
import { fromReactAria } from './codemods/from-react-aria'
import { migrations } from './migrations/index'
import type { Migration } from './migrations/index'

const OPTIONAL_CODEMODS: readonly Migration[] = [fromHeroUI, fromReactAria]

const USAGE = 'Usage: library migrate [directory] [--write] [--allow-dirty] [--only <name>] [--list]'
const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', 'build', 'coverage'])

interface Options {
  directory: string
  write: boolean
  allowDirty: boolean
  list: boolean
  selected: readonly Migration[]
}

interface FileReport {
  path: string
  /** The migrated text, or undefined when nothing changes. */
  result: string | undefined
  changes: { migration: string; lines: string[] }[]
  manual: { migration: string; line: number; message: string }[]
}

/** Runs `library migrate` and returns the process exit code. */
export function migrate(args: string[]): number {
  let parsed = parseOptions(args)
  if ('error' in parsed) {
    console.error(parsed.error)
    console.error(USAGE)
    return 1
  }
  let { directory, write, allowDirty, list, selected } = parsed
  if (list) {
    console.log('Migrations, oldest first:\n')
    for (let item of selected) console.log(`  ${item.name} (${item.changed})\n    ${item.summary}`)
    return 0
  }

  let root = resolve(process.cwd(), directory)
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(`Not a directory: ${directory}`)
    return 1
  }
  if (write && !allowDirty) {
    let problem = uncommittedWork(root)
    if (problem) {
      console.error(`${problem} No files were changed.`)
      console.error('Commit or set aside your work first, or pass --allow-dirty to write anyway.')
      return 1
    }
  }

  let paths = listFiles(root).filter((path) => selected.some((item) => item.files.test(path)))
  let reports = paths.map((path) => migrateFile(root, path, selected))
  let changed = reports.filter((report) => report.result !== undefined)
  let manual = reports.filter((report) => report.manual.length > 0)

  let failed: string[] = []
  if (write) {
    for (let report of changed) {
      try {
        writeFileSync(join(root, report.path), report.result!)
      } catch (error) {
        failed.push(`${report.path}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  }

  for (let report of changed) {
    for (let change of report.changes) {
      console.log(`${report.path} (${change.migration})`)
      console.log(`${change.lines.join('\n')}\n`)
    }
  }
  if (manual.length > 0) {
    console.log('Check these by hand:')
    for (let report of manual) {
      for (let item of report.manual) console.log(`  ${report.path}:${item.line} (${item.migration})\n    ${item.message}`)
    }
    console.log('')
  }

  let places = manual.reduce((total, report) => total + report.manual.length, 0)
  console.log(`Checked ${count(paths.length, 'file')}. ${count(changed.length - failed.length, 'file')} ${write ? 'changed' : 'would change'}, ${count(places, 'place')} to check by hand.`)
  if (!write && changed.length > 0) console.log('This was a preview. Run it again with --write to change the files.')
  for (let message of failed) console.error(`Could not write ${message}`)
  return failed.length > 0 ? 1 : 0
}

function parseOptions(args: string[]): Options | { error: string } {
  let options: Options = { directory: '.', write: false, allowDirty: false, list: false, selected: migrations }
  let directory: string | undefined
  for (let i = 0; i < args.length; i++) {
    let arg = args[i] ?? ''
    if (arg === '--write') options.write = true
    else if (arg === '--allow-dirty') options.allowDirty = true
    else if (arg === '--list') options.list = true
    else if (arg === '--only' || arg.startsWith('--only=')) {
      let name = arg === '--only' ? args[++i] : arg.slice('--only='.length)
      if (!name) return { error: 'Missing value for --only' }
      let found = [...migrations, ...OPTIONAL_CODEMODS].find((item) => item.name === name)
      if (!found) return { error: `Unknown migration: ${name}\nAvailable: ${migrations.map((item) => item.name).join(', ')}` }
      options.selected = [found]
    } else if (arg.startsWith('-')) return { error: `Unknown option: ${arg}` }
    else if (directory !== undefined) return { error: 'Pass one directory at a time.' }
    else directory = arg
  }
  return { ...options, directory: directory ?? options.directory }
}

function migrateFile(root: string, path: string, selected: readonly Migration[]): FileReport {
  let report: FileReport = { path, result: undefined, changes: [], manual: [] }
  let bytes = readFileSync(join(root, path))
  let original = bytes.toString('utf8')
  // Writing back text that did not decode cleanly would damage the file.
  if (!Buffer.from(original, 'utf8').equals(bytes)) return report

  let source = original
  for (let migration of selected) {
    if (!migration.files.test(path)) continue
    let { edits, manual } = migration.migrate(path, source)
    let next = applyEdits(source, edits)
    if (edits.length > 0 && !isSettled(migration, path, next, manual.length)) {
      report.manual.push({ migration: migration.name, line: lineAt(source, edits[0]!.start), message: 'The automatic change did not produce a stable result, so this file was left alone.' })
      continue
    }
    for (let item of manual) report.manual.push({ migration: migration.name, line: lineAt(source, item.offset), message: item.message })
    if (edits.length === 0) continue
    report.changes.push({ migration: migration.name, lines: describeEdits(source, edits) })
    source = next
  }
  if (source !== original) report.result = source
  return report
}

/** A second run must find nothing to change and nothing new to report, such as broken syntax. */
function isSettled(migration: Migration, path: string, source: string, manual: number): boolean {
  let again = migration.migrate(path, source)
  return again.edits.length === 0 && again.manual.length <= manual
}

function git(root: string, ...args: string[]): string | undefined {
  let result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  return result.status === 0 ? result.stdout : undefined
}

function uncommittedWork(root: string): string | undefined {
  let status = git(root, 'status', '--porcelain')
  if (status === undefined) return 'This directory is not in a Git repository, so changes could not be undone.'
  return status.trim() === '' ? undefined : 'The Git working tree has uncommitted changes.'
}

/** Files that Git tracks or would track, so ignored output is never rewritten. */
function listFiles(root: string): string[] {
  let listed = git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z')
  let paths = listed === undefined ? walkDirectory(root, root) : [...new Set(listed.split('\0'))]
  return paths
    .filter((path) => path !== '' && !path.split('/').includes('node_modules'))
    // Skips links, submodules, and tracked files that were deleted.
    .filter((path) => lstatSync(join(root, path), { throwIfNoEntry: false })?.isFile())
    .sort()
}

function walkDirectory(root: string, directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    let full = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name.startsWith('.') || SKIPPED_DIRECTORIES.has(entry.name) ? [] : walkDirectory(root, full)
    return entry.isFile() ? [relative(root, full).split(sep).join('/')] : []
  })
}

function count(total: number, noun: string): string {
  return `${total} ${noun}${total === 1 ? '' : 's'}`
}
