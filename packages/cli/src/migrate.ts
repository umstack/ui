import { migrations } from './migrations/index'
import { runMigrations } from './run-migrations'
import type { RunOptions } from './run-migrations'

const USAGE = 'Usage: library migrate [directory] [--write] [--allow-dirty] [--only <name>] [--list]'

interface Options extends RunOptions {
  list: boolean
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

  return runMigrations({ directory, write, allowDirty, selected })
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
      let found = migrations.find((item) => item.name === name)
      if (!found) return { error: `Unknown migration: ${name}\nAvailable: ${migrations.map((item) => item.name).join(', ')}` }
      options.selected = [found]
    } else if (arg.startsWith('-')) return { error: `Unknown option: ${arg}` }
    else if (directory !== undefined) return { error: 'Pass one directory at a time.' }
    else directory = arg
  }
  return { ...options, directory: directory ?? options.directory }
}
