import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { vsCodeSnippetsJson } from './catalog'

const USAGE = 'Usage: library snippets [directory] [--write] [--dry-run] [--output <path>]'
const DEFAULT_SNIPPETS_PATH = '.vscode/umstack.code-snippets'

interface SnippetsOptions {
  directory: string
  output: string
  write: boolean
}

function parseOptions(args: string[]): SnippetsOptions | { error: string } {
  let directory = '.'
  let hasDirectory = false
  let output = DEFAULT_SNIPPETS_PATH
  let write = false
  let dryRun = false

  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? ''
    if (arg === '--write') {
      write = true
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '-o' || arg === '--output' || arg.startsWith('--output=')) {
      const value = arg.startsWith('--output=') ? arg.slice('--output='.length) : args[++i]
      if (!value) return { error: `Missing value for ${arg === '-o' ? '-o' : '--output'}` }
      output = value
    } else if (arg.startsWith('-')) {
      return { error: `Unknown option: ${arg}` }
    } else if (hasDirectory) {
      return { error: 'Pass one directory at a time.' }
    } else {
      directory = arg
      hasDirectory = true
    }
  }

  return { directory, output, write: write && !dryRun }
}

/** Installs or previews VS Code autocomplete snippets generated from umstack source exports. */
export function snippets(args: string[]): number {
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

  const target = resolve(root, parsed.output)
  const displayPath = relative(root, target).split(sep).join('/') || parsed.output
  const snippetCount = Object.keys(JSON.parse(vsCodeSnippetsJson) as Record<string, unknown>).length

  if (existsSync(target)) {
    const existing = readFileSync(target, 'utf8')
    if (existing === vsCodeSnippetsJson) {
      console.log(`VS Code snippets are already up to date at ${displayPath} (${snippetCount} snippets).`)
      return 0
    }
    if (!parsed.write) {
      console.log(`Would update ${displayPath} (${snippetCount} snippets).`)
      console.log('This was a dry run. Run again with --write to write the file.')
      return 0
    }
    writeFileSync(target, vsCodeSnippetsJson)
    console.log(`Updated ${displayPath} (${snippetCount} snippets).`)
    return 0
  }

  if (!parsed.write) {
    console.log(`Would create ${displayPath} (${snippetCount} snippets).`)
    console.log('This was a dry run. Run again with --write to write the file.')
    return 0
  }

  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, vsCodeSnippetsJson)
  console.log(`Created ${displayPath} (${snippetCount} snippets).`)
  return 0
}
