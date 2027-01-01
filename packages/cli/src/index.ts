#!/usr/bin/env node

// The commands are loaded on demand with `await`, which needs a module.
export {}

let [command, ...args] = process.argv.slice(2)

switch (command) {
  case 'add': {
    let { add } = await import('./add')
    process.exitCode = add(args)
    break
  }
  case 'list': {
    let { list } = await import('./add')
    process.exitCode = list()
    break
  }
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

function printHelp() {
  console.log(`library — Developer tools and templates for umstack apps

Commands:
  add <component...>            Copy starter components for the framework of your project
  list                          Show available components and their frameworks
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

Add options:
  --framework <name>   web, react, remix, vue, svelte, solid or angular. Needed when package.json
                       does not name exactly one framework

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
  npx @umstack/cli add counter --framework vue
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
