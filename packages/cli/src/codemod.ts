import { statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { applyEdits, describeEdits, lineAt } from './edits'
import { countLabel, listProjectFiles, readUtf8File, uncommittedWork } from './files'
import { migrateFromHeroUI } from './codemods/from-heroui'
import { migrateFromReactAria } from './codemods/from-react-aria'
import type { MigrationResult } from './migrations/index'

const USAGE = 'Usage: library codemod <heroui|react-aria> [directory] [--write] [--dry-run] [--allow-dirty] [--adapter <react|solid|remix>] [--list]'
const VALID_ADAPTERS = new Set(['react', 'solid', 'remix'])

interface CodemodEntry {
  name: string
  summary: string
  files: RegExp
  run(path: string, source: string, adapter: string): MigrationResult
}

export const codemods: readonly CodemodEntry[] = [
  {
    name: 'heroui',
    summary: 'Migrate HeroUI / NextUI v2 imports and props (`@heroui/*`, `@nextui-org/*`) to umstack',
    files: /\.[cm]?[jt]sx?$/,
    run: migrateFromHeroUI,
  },
  {
    name: 'react-aria',
    summary: 'Migrate React Aria Components (`react-aria-components`) imports and props to umstack',
    files: /\.[cm]?[jt]sx?$/,
    run: migrateFromReactAria,
  },
]

interface CodemodOptions {
  list: boolean
  codemod?: CodemodEntry
  directory: string
  write: boolean
  allowDirty: boolean
  adapter: string
}

function parseOptions(args: string[]): CodemodOptions | { error: string } {
  let list = false
  let codemodName: string | undefined
  let directory: string | undefined
  let write = false
  let dryRun = false
  let allowDirty = false
  let adapter = 'react'

  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? ''
    if (arg === '--list') list = true
    else if (arg === '--write') write = true
    else if (arg === '--dry-run') dryRun = true
    else if (arg === '--allow-dirty') allowDirty = true
    else if (arg === '--adapter' || arg.startsWith('--adapter=')) {
      const value = arg === '--adapter' ? args[++i] : arg.slice('--adapter='.length)
      if (!value) return { error: 'Missing value for --adapter' }
      if (!VALID_ADAPTERS.has(value)) {
        return { error: `Unknown adapter: ${value}\nAvailable: ${[...VALID_ADAPTERS].join(', ')}` }
      }
      adapter = value
    } else if (arg.startsWith('-')) {
      return { error: `Unknown option: ${arg}` }
    } else if (!codemodName) {
      codemodName = arg
    } else if (!directory) {
      directory = arg
    } else {
      return { error: 'Pass a codemod name and at most one directory.' }
    }
  }

  if (list) {
    return { list: true, directory: directory ?? '.', write: false, allowDirty, adapter }
  }

  if (!codemodName) {
    return { error: `Missing codemod name.\nAvailable: ${codemods.map(c => c.name).join(', ')}` }
  }

  const found = codemods.find(c => c.name === codemodName)
  if (!found) {
    return { error: `Unknown codemod: ${codemodName}\nAvailable: ${codemods.map(c => c.name).join(', ')}` }
  }

  return {
    list: false,
    codemod: found,
    directory: directory ?? '.',
    write: write && !dryRun,
    allowDirty,
    adapter,
  }
}

interface FileReport {
  path: string
  result: string | undefined
  lines: string[]
  manual: { line: number; message: string }[]
}

function runOnFile(root: string, path: string, entry: CodemodEntry, adapter: string): FileReport {
  const report: FileReport = { path, result: undefined, lines: [], manual: [] }
  const original = readUtf8File(join(root, path))
  if (original === undefined) return report

  const { edits, manual } = entry.run(path, original, adapter)
  const next = applyEdits(original, edits)
  if (edits.length > 0) {
    const again = entry.run(path, next, adapter)
    if (again.edits.length > 0 || again.manual.length > manual.length) {
      report.manual.push({
        line: lineAt(original, edits[0]!.start),
        message: 'The automatic change did not produce a stable result, so this file was left alone.',
      })
      return report
    }
  }
  for (const item of manual) {
    report.manual.push({ line: lineAt(original, item.offset), message: item.message })
  }
  if (edits.length > 0 && next !== original) {
    report.lines = describeEdits(original, edits)
    report.result = next
  }
  return report
}

/** Runs `library codemod` with dry-run preview by default and idempotency verification. */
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

  const entry = parsed.codemod!
  const root = resolve(process.cwd(), parsed.directory)
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(`Not a directory: ${parsed.directory}`)
    return 1
  }

  if (parsed.write && !parsed.allowDirty) {
    const problem = uncommittedWork(root)
    if (problem) {
      console.error(`${problem} No files were changed.`)
      console.error('Commit or set aside your work first, or pass --allow-dirty to write anyway.')
      return 1
    }
  }

  const paths = listProjectFiles(root).filter(path => entry.files.test(path))
  const reports = paths.map(path => runOnFile(root, path, entry, parsed.adapter))
  const changed = reports.filter(report => report.result !== undefined)
  const manual = reports.filter(report => report.manual.length > 0)

  const failed: string[] = []
  if (parsed.write) {
    for (const report of changed) {
      try {
        writeFileSync(join(root, report.path), report.result!)
      } catch (error) {
        failed.push(`${report.path}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  }

  for (const report of changed) {
    console.log(`${report.path} (codemod:${entry.name})`)
    console.log(`${report.lines.join('\n')}\n`)
  }
  if (manual.length > 0) {
    console.log('Check these by hand:')
    for (const report of manual) {
      for (const item of report.manual) {
        console.log(`  ${report.path}:${item.line} (codemod:${entry.name})\n    ${item.message}`)
      }
    }
    console.log('')
  }

  const places = manual.reduce((total, report) => total + report.manual.length, 0)
  console.log(
    `Checked ${countLabel(paths.length, 'file')}. ${countLabel(changed.length - failed.length, 'file')} ${parsed.write ? 'changed' : 'would change'}, ${countLabel(places, 'place')} to check by hand.`,
  )
  if (!parsed.write && changed.length > 0) {
    console.log('This was a dry run. Run again with --write to change the files.')
  }
  for (const message of failed) console.error(`Could not write ${message}`)
  return failed.length > 0 ? 1 : 0
}
