#!/usr/bin/env node

import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { registry } from './registry'
import type { RegistryEntry } from './registry'

let [command, ...args] = process.argv.slice(2)

let DEFAULT_OUTPUT_DIR = 'components'

switch (command) {
  case 'add':
    add(args)
    break
  case 'list':
    list()
    break
  case 'doctor': {
    let { doctor } = await import('./doctor')
    process.exitCode = doctor(args)
    break
  }
  case 'init': {
    let { init } = await import('./init')
    process.exitCode = init(args)
    break
  }
  case 'codemod': {
    let { codemod } = await import('./codemod')
    process.exitCode = codemod(args)
    break
  }
  case 'report': {
    let { report } = await import('./report')
    process.exitCode = report(args)
    break
  }
  case 'snippets': {
    let { snippets } = await import('./snippets')
    process.exitCode = snippets(args)
    break
  }
  case 'migrate': {
    // Loaded on demand so the other commands do not pay for the parser.
    let { migrate } = await import('./migrate')
    process.exitCode = migrate(args)
    break
  }
  case undefined:
  case 'help':
  case '-h':
  case '--help':
    printHelp()
    break
  default:
    console.error(`Unknown command: ${command}`)
    console.error('Run `library --help` for usage.')
    process.exit(1)
}

function add(args: string[]) {
  let outputDir = DEFAULT_OUTPUT_DIR
  let names: string[] = []

  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? ''
    if (arg === '-o' || arg === '--output') {
      let value = args[i + 1]
      if (value === undefined || value === '') {
        console.error(`Missing value for ${arg}`)
        console.error('Usage: library add <component...> [-o output-dir]')
        process.exit(1)
      }
      outputDir = value
      i++
    } else if (arg.startsWith('--output=')) {
      outputDir = arg.slice('--output='.length)
      if (!outputDir) {
        console.error('Missing value for --output')
        process.exit(1)
      }
    } else {
      names.push(arg)
    }
  }

  if (names.length === 0) {
    console.error('Usage: library add <component...> [-o output-dir]')
    process.exit(1)
  }

  // Resolve every name before writing so a typo cannot leave a partial copy behind.
  let entries: RegistryEntry[] = []
  let unknown = names.filter((name) => !registry.some((e) => e.name === name))
  if (unknown.length > 0) {
    for (let name of new Set(unknown)) console.error(`Unknown component: ${name}`)
    console.error(`Available: ${registry.map((e) => e.name).join(', ')}`)
    process.exit(1)
  }
  for (let name of new Set(names)) {
    entries.push(registry.find((e) => e.name === name)!)
  }

  let targetDir = resolve(process.cwd(), outputDir)
  let allDeps = new Set<string>()

  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true })
  }

  for (let entry of entries) {
    for (let file of entry.files) {
      let filePath = join(targetDir, file.name)
      if (existsSync(filePath)) {
        console.log(`  skip ${file.name} (already exists)`)
        continue
      }
      writeFileSync(filePath, file.content)
      console.log(`  created ${join(outputDir, file.name)}`)
    }

    for (let dep of entry.dependencies) {
      allDeps.add(dep)
    }
  }

  if (allDeps.size > 0) {
    console.log('')
    console.log('Required peer dependencies:')
    for (let dep of allDeps) {
      console.log(`  ${dep}`)
    }
  }
}

function list() {
  console.log('Available components:\n')
  for (let entry of registry) {
    console.log(`  ${entry.name} — ${entry.description}`)
  }
}

function printHelp() {
  console.log(`library — Developer tools and templates for umstack apps

Commands:
  add <component...> [-o dir]   Copy starter components into your project
  list                          Show available components
  doctor [dir]                  Check versions, missing styles and double packages
  init [dir]                    Set up the shared styles and a theme file
  codemod <name> [dir]          Move React code from heroui or react-aria to umstack
  report [dir...]               Show which apps use which components, props and versions
  snippets [dir]                Add snippets for VS Code (.vscode/umstack.code-snippets)
  migrate [dir]                 Update code for breaking changes in umstack

init, codemod, snippets and migrate only show their changes until you add --write.

Options:
  -o, --output <dir>   Output directory (default: components). For snippets, the output file
  --write              Write the changes
  --allow-dirty        Write even with uncommitted changes or without Git (init, codemod, migrate)
  --json               Print JSON (doctor, report)
  --markdown           Print Markdown (report)
  -h, --help           Show this help

Init options:
  --accent <hex>       Primary color, for example 2563eb
  --adapter <name>     web, react, remix, vue, svelte, solid or angular
  --entry <file>       File that loads the styles
  --theme-file <file>  Where to write the theme

Codemod and migrate options:
  --list               Show what is available
  --only <name>        Run one migration (migrate)

Examples:
  npx @umstack/cli add counter
  npx @umstack/cli add counter toggle -o src/components
  npx @umstack/cli list
  npx @umstack/cli doctor
  npx @umstack/cli init --accent 2563eb --write
  npx @umstack/cli codemod heroui src --write
  npx @umstack/cli codemod react-aria src
  npx @umstack/cli report apps/web apps/admin --markdown
  npx @umstack/cli snippets --write
  npx @umstack/cli migrate
  npx @umstack/cli migrate src --write`)
}
