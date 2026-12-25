import { spawnSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', 'build', 'coverage', '.git', '.svelte-kit', '.angular', '.next', '.nuxt'])

export function runGit(root: string, ...args: string[]): string | undefined {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  return result.status === 0 ? result.stdout : undefined
}

export function uncommittedWork(root: string): string | undefined {
  const gitStatus = runGit(root, 'status', '--porcelain')
  if (gitStatus === undefined) return 'This directory is not in a Git repository, so changes could not be undone.'
  return gitStatus.trim() === '' ? undefined : 'The Git working tree has uncommitted changes.'
}

/** Files that Git tracks or would track, or a plain directory walk outside Git. Never enters `node_modules`. */
export function listProjectFiles(root: string): string[] {
  const listed = runGit(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z')
  const paths = listed === undefined ? walkDirectory(root, root) : [...new Set(listed.split('\0'))]
  return paths
    .filter(item => item !== '' && !item.split('/').includes('node_modules'))
    .filter(item => lstatSync(join(root, item), { throwIfNoEntry: false })?.isFile())
    .sort()
}

function walkDirectory(root: string, directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const full = join(directory, entry.name)
    if (entry.isDirectory()) {
      return entry.name.startsWith('.') || SKIPPED_DIRECTORIES.has(entry.name) ? [] : walkDirectory(root, full)
    }
    return entry.isFile() ? [relative(root, full).split(sep).join('/')] : []
  })
}

export function readUtf8File(filePath: string): string | undefined {
  const bytes = readFileSync(filePath)
  const text = bytes.toString('utf8')
  return Buffer.from(text, 'utf8').equals(bytes) ? text : undefined
}

export function countLabel(total: number, noun: string): string {
  return `${total} ${noun}${total === 1 ? '' : 's'}`
}
