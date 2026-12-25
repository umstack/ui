import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { vsCodeSnippetsJson } from './catalog'
import { isInside, readTextFile } from './files'

const USAGE = 'Usage: library snippets [directory] [--write] [--output <path>]'
const DEFAULT_OUTPUT = '.vscode/umstack.code-snippets'
const HEADER = /^\/\/ Written by `library snippets` \(([0-9a-f]{16})\)\.[^\n]*\n/

interface SnippetsOptions {
  directory: string
  output: string
  write: boolean
}

function parseOptions(args: string[]): SnippetsOptions | { error: string } {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { write: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, output: { type: 'string', short: 'o' } },
    })
    if (positionals.length > 1) return { error: 'Pass one directory at a time.' }
    if (values.output === '') return { error: 'Missing value for --output' }
    return {
      directory: positionals[0] ?? '.',
      output: values.output ?? DEFAULT_OUTPUT,
      write: values.write === true && values['dry-run'] !== true,
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}

const checksum = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 16)

/** The first line lets a later version see whether a person has changed the file. */
function withHeader(json: string): string {
  return `// Written by \`library snippets\` (${checksum(json)}). Keep your own snippets in another file.\n${json}`
}

/** Whether the text is exactly what some version of this command wrote. */
function isUntouched(text: string): boolean {
  // Git may have changed the line endings.
  const normal = text.replaceAll('\r\n', '\n')
  const header = HEADER.exec(normal)
  return header !== null && header[1] === checksum(normal.slice(header[0].length))
}

/** Writes the VS Code snippets into a project. A file that a person has changed is never replaced. */
export function snippets(args: string[]): number {
  const options = parseOptions(args)
  if ('error' in options) {
    console.error(options.error)
    console.error(USAGE)
    return 1
  }
  const root = resolve(process.cwd(), options.directory)
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(`Not a directory: ${options.directory}`)
    return 1
  }

  const target = resolve(root, options.output)
  const shown = relative(root, target).split(sep).join('/')
  if (!isInside(root, target)) {
    console.error(`${shown} leads out of ${options.directory}. No file was written.`)
    return 1
  }
  const content = withHeader(vsCodeSnippetsJson)
  const count = `${Object.keys(JSON.parse(vsCodeSnippetsJson) as Record<string, unknown>).length} snippets`

  const exists = existsSync(target)
  if (exists) {
    const file = readTextFile(target)
    const text = file.kind === 'text' ? file.text : undefined
    if (text === undefined || !isUntouched(text)) {
      console.error(`${shown} was not written by this command, or it was changed later. It was left as it is.`)
      console.error('Move your own snippets to another file and delete this one, or pass --output with another path.')
      return 1
    }
    if (text.replaceAll('\r\n', '\n') === content) {
      console.log(`${shown} is up to date (${count}).`)
      return 0
    }
  }
  if (!options.write) {
    console.log(`Would ${exists ? 'update' : 'create'} ${shown} (${count}).`)
    console.log('This was a preview. Run it again with --write to write the file.')
    return 0
  }
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, content, { flag: exists ? 'w' : 'wx' })
  console.log(`${exists ? 'Updated' : 'Created'} ${shown} (${count}).`)
  return 0
}
