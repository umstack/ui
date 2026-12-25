import { join, resolve } from 'node:path'
import { statSync, writeFileSync } from 'node:fs'
import { applyEdits, describeEdits, lineAt } from './edits'
import { countLabel as count, listProjectFiles, readTextFile, uncommittedWork } from './files'
import type { Migration } from './migrations/index'

export interface RunOptions {
  directory: string
  write: boolean
  allowDirty: boolean
  selected: readonly Migration[]
}

interface FileReport {
  path: string
  /** The migrated text, or undefined when nothing changes. */
  result: string | undefined
  changes: { migration: string; lines: string[] }[]
  /** Why the file could not be read. */
  unreadable?: string
  manual: { migration: string; line: number; message: string }[]
}

/** Previews or writes the selected migrations and returns the process exit code. */
export function runMigrations({ directory, write, allowDirty, selected }: RunOptions): number {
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

  let paths = listProjectFiles(root).filter((path) => selected.some((item) => item.files.test(path)))
  let reports = paths.map((path) => migrateFile(root, path, selected))
  let changed = reports.filter((report) => report.result !== undefined)
  let manual = reports.filter((report) => report.manual.length > 0)

  let unread = reports.flatMap((report) => report.unreadable === undefined ? [] : [`Could not read ${report.path}: ${report.unreadable}`])
  if (write && unread.length > 0) {
    for (let message of unread) console.error(message)
    console.error('No files were changed. Make these files readable, or remove them, and run it again.')
    return 1
  }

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
  for (let message of unread) console.error(message)
  for (let message of failed) console.error(`Could not write ${message}`)
  return failed.length + unread.length > 0 ? 1 : 0
}

function migrateFile(root: string, path: string, selected: readonly Migration[]): FileReport {
  let report: FileReport = { path, result: undefined, changes: [], manual: [] }
  let file = readTextFile(join(root, path))
  if (file.kind === 'unreadable') return { ...report, unreadable: file.reason }
  // Writing back text that did not decode cleanly would damage the file.
  if (file.kind === 'binary') {
    let [migration] = selected
    return { ...report, manual: [{ migration: migration!.name, line: 1, message: 'This file is not UTF-8 text, so it was not checked.' }] }
  }
  let original = file.text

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
