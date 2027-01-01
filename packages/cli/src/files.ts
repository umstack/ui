import { spawnSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', 'build', 'coverage'])

function runGit(root: string, ...args: string[]): string | undefined {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  return result.status === 0 ? result.stdout : undefined
}

/** Why writing is not safe: changes that Git could not bring back. `path` limits the check to one file. */
export function uncommittedWork(root: string, path?: string): string | undefined {
  const status = runGit(root, 'status', '--porcelain', ...path === undefined ? [] : ['--ignored', '--', `:(literal)${path}`])
  if (status === undefined) return 'This directory is not in a Git repository, so changes could not be undone.'
  if (status.trim() === '') return undefined
  return path === undefined ? 'The Git working tree has uncommitted changes.' : `${path} has uncommitted changes.`
}

/** The folder and every folder above it, closest first. */
export function ancestors(directory: string): string[] {
  const parent = dirname(directory)
  return parent === directory ? [directory] : [directory, ...ancestors(parent)]
}

/** Whether the path is in the folder once links are followed. The file itself may not exist yet. */
export function isInside(root: string, path: string): boolean {
  let existing = path
  while (!lstatSync(existing, { throwIfNoEntry: false })) existing = dirname(existing)
  let real: string
  try {
    real = realpathSync(existing)
  } catch {
    // A link that leads nowhere.
    return false
  }
  const fromRoot = relative(realpathSync(root), real)
  return fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot)
}

/** Files that Git tracks or would track, so ignored output is never read or rewritten. */
export function listProjectFiles(root: string): string[] {
  const listed = runGit(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z')
  const paths = listed === undefined ? walkDirectory(root, root) : [...new Set(listed.split('\0'))]
  return paths
    .filter(path => path !== '' && !path.split('/').includes('node_modules'))
    // Skips links, submodules, and tracked files that were deleted.
    .filter(path => lstatSync(join(root, path), { throwIfNoEntry: false })?.isFile())
    .sort()
}

function walkDirectory(root: string, directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const full = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name.startsWith('.') || SKIPPED_DIRECTORIES.has(entry.name) ? [] : walkDirectory(root, full)
    return entry.isFile() ? [relative(root, full).split(sep).join('/')] : []
  })
}

export type TextFile =
  | { kind: 'text'; text: string }
  /** The bytes are not valid UTF-8, so writing the text back would damage the file. */
  | { kind: 'binary' }
  | { kind: 'unreadable'; reason: string }

export function readTextFile(path: string): TextFile {
  let bytes: Buffer
  try {
    bytes = readFileSync(path)
  } catch (error) {
    return { kind: 'unreadable', reason: error instanceof Error ? error.message : String(error) }
  }
  const text = bytes.toString('utf8')
  return Buffer.from(text, 'utf8').equals(bytes) ? { kind: 'text', text } : { kind: 'binary' }
}

export type JsonFile = { kind: 'missing' } | { kind: 'object'; value: Record<string, unknown> } | { kind: 'invalid'; reason: string }

/** Reads a JSON object, such as a `package.json`. */
export function readJsonObject(path: string): JsonFile {
  if (!lstatSync(path, { throwIfNoEntry: false })) return { kind: 'missing' }
  const file = readTextFile(path)
  if (file.kind !== 'text') return { kind: 'invalid', reason: file.kind === 'binary' ? 'it is not UTF-8 text' : file.reason }
  try {
    const value: unknown = JSON.parse(file.text.replace(/^\uFEFF/, ''))
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? { kind: 'object', value: value as Record<string, unknown> }
      : { kind: 'invalid', reason: 'it does not hold a JSON object' }
  } catch (error) {
    return { kind: 'invalid', reason: error instanceof Error ? error.message : String(error) }
  }
}

/** The entries of `dependencies` and similar sections, later sections first. */
export function dependenciesOf(manifest: Record<string, unknown>, ...sections: string[]): Map<string, string> {
  const found = new Map<string, string>()
  for (const section of sections) {
    const entries = manifest[section]
    if (typeof entries !== 'object' || entries === null) continue
    for (const [name, version] of Object.entries(entries)) if (typeof version === 'string') found.set(name, version)
  }
  return found
}

export function countLabel(total: number, noun: string): string {
  return `${total} ${noun}${total === 1 ? '' : 's'}`
}
