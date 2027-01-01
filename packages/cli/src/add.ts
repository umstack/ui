import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ADAPTERS, findAdapter, isAdapter } from './adapters'
import type { Adapter } from './adapters'
import { registry, templateDependencies } from './registry'

const USAGE = 'Usage: library add <component...> [--framework <name>] [-o output-dir]'
const DEFAULT_OUTPUT_DIR = 'components'

interface AddOptions {
  names: Set<string>
  outputDir: string
  framework: Adapter | undefined
}

function parseOptions(args: string[]): AddOptions | { error: string } {
  const names = new Set<string>()
  let outputDir = DEFAULT_OUTPUT_DIR
  let framework: Adapter | undefined

  const rest = [...args]
  for (let arg = rest.shift(); arg !== undefined; arg = rest.shift()) {
    const [, option, inline] = /^(-o|--output|--framework)(?:=(.*))?$/s.exec(arg) ?? []
    if (option === undefined || (option === '-o' && inline !== undefined)) {
      names.add(arg)
      continue
    }
    const value = inline ?? rest.shift()
    if (value === undefined || value === '') return { error: `Missing value for ${option}\n${USAGE}` }
    if (option !== '--framework') outputDir = value
    else if (isAdapter(value)) framework = value
    else return { error: `Unknown framework: ${value}\nAvailable: ${ADAPTERS.join(', ')}` }
  }

  if (names.size === 0) return { error: USAGE }
  return { names, outputDir, framework }
}

/** Copies templates for the framework of the project. Existing files stay as they are. */
export function add(args: string[]): number {
  const options = parseOptions(args)
  if ('error' in options) {
    console.error(options.error)
    return 1
  }
  const { names, outputDir } = options

  // Check every name before writing so a typo cannot leave a partial copy behind.
  const unknown = [...names].filter(name => !registry.some(entry => entry.name === name))
  if (unknown.length > 0) {
    for (const name of unknown) console.error(`Unknown component: ${name}`)
    console.error(`Available: ${registry.map(entry => entry.name).join(', ')}`)
    return 1
  }

  const found = options.framework === undefined ? findAdapter(process.cwd()) : { adapter: options.framework }
  if ('error' in found) {
    console.error(found.error)
    console.error(`Choose one with --framework <name>: ${ADAPTERS.join(', ')}. No files were written.`)
    return 1
  }

  const targetDir = resolve(process.cwd(), outputDir)
  if (!existsSync(targetDir)) mkdirSync(targetDir, { recursive: true })

  console.log(`umstack add, framework: ${found.adapter}`)
  for (const name of names) {
    for (const entry of registry) {
      if (entry.name !== name) continue
      for (const file of entry.files) {
        if (file.framework !== found.adapter) continue
        const path = join(targetDir, file.name)
        if (existsSync(path)) {
          console.log(`  skip ${file.name} (already exists)`)
          continue
        }
        writeFileSync(path, file.content)
        console.log(`  created ${join(outputDir, file.name)}`)
      }
    }
  }

  console.log('\nRequired peer dependencies:')
  for (const dependency of templateDependencies[found.adapter]) console.log(`  ${dependency}`)
  return 0
}

export function list(): number {
  console.log('Available components:\n')
  for (const { name, description, files } of registry) {
    console.log(`  ${name} — ${description}`)
    console.log(`      ${files.map(file => file.framework).join(', ')}`)
  }
  return 0
}
