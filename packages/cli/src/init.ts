import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { cliCatalog } from './catalog'
import { describeEdits } from './edits'
import { readUtf8File } from './files'

const USAGE = 'Usage: library init [directory] [--write] [--dry-run] [--adapter <name>] [--accent <#hex>] [--entry <file>] [--theme-file <file>]'
const VALID_ADAPTERS = new Set(['web', 'react', 'remix', 'vue', 'svelte', 'solid', 'angular'])
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

const ENTRY_CANDIDATES = [
  'src/main.tsx',
  'src/main.ts',
  'src/main.jsx',
  'src/main.js',
  'src/index.tsx',
  'src/index.ts',
  'src/index.jsx',
  'src/index.js',
  'src/entry.tsx',
  'src/entry.ts',
  'src/app.tsx',
  'app/root.tsx',
  'src/styles.css',
  'src/index.css',
  'index.html',
]

interface InitOptions {
  directory: string
  write: boolean
  adapter?: string
  accent: string
  entry?: string
  themeFile?: string
}

function parseOptions(args: string[]): InitOptions | { error: string } {
  let directory = '.'
  let hasDirectory = false
  let write = false
  let dryRun = false
  let adapter: string | undefined
  let accent = '#006fee'
  let entry: string | undefined
  let themeFile: string | undefined

  const readFlagValue = (arg: string, flag: string, next: string | undefined): string | undefined => {
    return arg.startsWith(`${flag}=`) ? arg.slice(flag.length + 1) : next
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? ''
    if (arg === '--write') {
      write = true
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--adapter' || arg.startsWith('--adapter=')) {
      const value = readFlagValue(arg, '--adapter', arg === '--adapter' ? args[++i] : undefined)
      if (!value) return { error: 'Missing value for --adapter' }
      if (!VALID_ADAPTERS.has(value)) {
        return { error: `Unknown adapter: ${value}\nAvailable: ${[...VALID_ADAPTERS].join(', ')}` }
      }
      adapter = value
    } else if (arg === '--accent' || arg.startsWith('--accent=')) {
      const value = readFlagValue(arg, '--accent', arg === '--accent' ? args[++i] : undefined)
      if (!value) return { error: 'Missing value for --accent' }
      if (!HEX_COLOR.test(value)) {
        return { error: `Invalid --accent color "${value}". Use a 3-digit or 6-digit hex color such as #006fee.` }
      }
      accent = value.toLowerCase()
    } else if (arg === '--entry' || arg.startsWith('--entry=')) {
      const value = readFlagValue(arg, '--entry', arg === '--entry' ? args[++i] : undefined)
      if (!value) return { error: 'Missing value for --entry' }
      entry = value
    } else if (arg === '--theme-file' || arg.startsWith('--theme-file=')) {
      const value = readFlagValue(arg, '--theme-file', arg === '--theme-file' ? args[++i] : undefined)
      if (!value) return { error: 'Missing value for --theme-file' }
      themeFile = value
    } else if (arg.startsWith('-')) {
      return { error: `Unknown option: ${arg}` }
    } else if (hasDirectory) {
      return { error: 'Pass one directory at a time.' }
    } else {
      directory = arg
      hasDirectory = true
    }
  }

  return { directory, write: write && !dryRun, adapter, accent, entry, themeFile }
}

function detectAdapter(root: string): { adapter: string; missingPackages: string[] } {
  const manifestPath = join(root, 'package.json')
  let deps: Record<string, string> = {}
  if (existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        dependencies?: Record<string, string>
        devDependencies?: Record<string, string>
      }
      deps = { ...parsed.devDependencies, ...parsed.dependencies }
    } catch {
      deps = {}
    }
  }

  const explicit = [...VALID_ADAPTERS].find(id => `@umstack/${id}` in deps)
  let adapter = explicit
  if (!adapter) {
    if ('@remix-run/component' in deps) adapter = 'remix'
    else if ('react' in deps) adapter = 'react'
    else if ('vue' in deps) adapter = 'vue'
    else if ('svelte' in deps) adapter = 'svelte'
    else if ('solid-js' in deps) adapter = 'solid'
    else if ('@angular/core' in deps) adapter = 'angular'
    else adapter = 'web'
  }

  const missingPackages: string[] = []
  const adapterPkg = `@umstack/${adapter}`
  if (!('@umstack/core' in deps)) missingPackages.push('@umstack/core')
  if (!(adapterPkg in deps)) missingPackages.push(adapterPkg)
  const peers = cliCatalog.packages[adapterPkg]?.peerDependencies ?? {}
  for (const peer of Object.keys(peers)) {
    if (peer !== '@umstack/core' && !(peer in deps)) missingPackages.push(peer)
  }

  return { adapter, missingPackages }
}

function relativeImportPath(fromFile: string, toFile: string): string {
  const rel = relative(dirname(fromFile), toFile).split(sep).join('/')
  return rel.startsWith('.') ? rel : `./${rel}`
}

function buildThemeCss(accent: string): string {
  return `/* umstack theme overrides — loaded after @umstack/core/css */
:root,
[data-theme="light"] {
  --um-primary: ${accent};
  --um-primary-foreground: #ffffff;
  --um-focus: var(--um-primary);
  --um-radius-small: 8px;
  --um-radius-medium: 12px;
  --um-radius-large: 14px;
}

[data-theme="dark"] {
  --um-primary: ${accent};
  --um-primary-foreground: #ffffff;
  --um-focus: var(--um-primary);
}
`
}

function findInsertionOffset(source: string): number {
  let offset = 0
  if (source.startsWith('\uFEFF')) offset = 1
  if (source.startsWith('#!', offset)) {
    const newline = source.indexOf('\n', offset)
    offset = newline === -1 ? source.length : newline + 1
  }
  while (true) {
    const directive = /^[ \t]*['"]use (?:strict|client|server)['"];?[ \t]*\r?\n/.exec(source.slice(offset))
    if (!directive) break
    offset += directive[0].length
  }
  return offset
}

interface EntryUpdate {
  path: string
  before: string
  after: string
  addedLines: string[]
}

function planEntryUpdate(root: string, entryRel: string, themeAbs: string, adapter: string): EntryUpdate | undefined {
  const entryAbs = join(root, entryRel)
  const before = readUtf8File(entryAbs)
  if (before === undefined) return undefined

  const ext = extname(entryRel).toLowerCase()
  const themeSpecifier = relativeImportPath(entryAbs, themeAbs)
  const eol = before.includes('\r\n') ? '\r\n' : '\n'
  const hasCoreCss = /@umstack\/core\/css(?=['"])/.test(before) || (adapter === 'web' && /['"]@umstack\/web['"]/.test(before))
  const hasThemeImport = before.includes(themeSpecifier)

  if (ext === '.css' || ext === '.scss') {
    const linesToAdd: string[] = []
    if (!hasCoreCss) linesToAdd.push("@import '@umstack/core/css';")
    if (!hasThemeImport) linesToAdd.push(`@import '${themeSpecifier}';`)
    if (linesToAdd.length === 0) return undefined
    const block = `${linesToAdd.join(eol)}${eol}`
    const after = `${block}${before}`
    return { path: entryRel, before, after, addedLines: linesToAdd }
  }

  if (ext === '.html') {
    if (hasThemeImport) return undefined
    const linkTag = `  <link rel="stylesheet" href="${themeSpecifier}" />`
    const headClose = before.indexOf('</head>')
    if (headClose === -1) return undefined
    const after = `${before.slice(0, headClose)}${linkTag}${eol}${before.slice(headClose)}`
    return { path: entryRel, before, after, addedLines: [linkTag.trim()] }
  }

  const linesToAdd: string[] = []
  if (!hasCoreCss) {
    linesToAdd.push(adapter === 'web' ? "import '@umstack/web'" : "import '@umstack/core/css'")
  }
  if (!hasThemeImport) linesToAdd.push(`import '${themeSpecifier}'`)
  if (linesToAdd.length === 0) return undefined

  const offset = findInsertionOffset(before)
  const block = `${linesToAdd.join(eol)}${eol}`
  const after = `${before.slice(0, offset)}${block}${before.slice(offset)}`
  return { path: entryRel, before, after, addedLines: linesToAdd }
}

/** Sets up umstack shared styles and a theme stylesheet with dry-run preview by default. */
export function init(args: string[]): number {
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

  const detected = detectAdapter(root)
  const adapter = parsed.adapter ?? detected.adapter
  const hasSrcDir = statSync(join(root, 'src'), { throwIfNoEntry: false })?.isDirectory() ?? false
  const themeRel = parsed.themeFile ?? (hasSrcDir ? 'src/styles/umstack-theme.css' : 'styles/umstack-theme.css')
  const themeAbs = resolve(root, themeRel)
  const themeExists = existsSync(themeAbs)
  const themeCss = buildThemeCss(parsed.accent)

  let entryRel: string | undefined
  if (parsed.entry) {
    const candidate = resolve(root, parsed.entry)
    if (!existsSync(candidate)) {
      console.error(`Entry file not found: ${parsed.entry}`)
      return 1
    }
    entryRel = relative(root, candidate).split(sep).join('/')
  } else {
    entryRel = ENTRY_CANDIDATES.find(candidate => existsSync(join(root, candidate)))
  }

  const entryUpdate = entryRel ? planEntryUpdate(root, entryRel, themeAbs, adapter) : undefined
  const plannedWrites = (themeExists ? 0 : 1) + (entryUpdate ? 1 : 0)

  console.log(`umstack init — adapter: @umstack/${adapter}`)
  if (themeExists) {
    console.log(`  skip ${themeRel} (already exists)`)
  } else if (parsed.write) {
    mkdirSync(dirname(themeAbs), { recursive: true })
    writeFileSync(themeAbs, themeCss)
    console.log(`  created ${themeRel}`)
  } else {
    console.log(`  would create ${themeRel}`)
  }

  if (entryUpdate) {
    if (parsed.write) {
      writeFileSync(join(root, entryUpdate.path), entryUpdate.after)
      console.log(`  updated ${entryUpdate.path}`)
    } else {
      console.log(`  would update ${entryUpdate.path}`)
      const insertionOffset = findInsertionOffset(entryUpdate.before)
      const addedBlock = `${entryUpdate.addedLines.join('\n')}\n`
      for (const line of describeEdits(entryUpdate.before, [{ start: insertionOffset, end: insertionOffset, text: addedBlock }])) {
        console.log(`  ${line}`)
      }
    }
  } else if (entryRel) {
    console.log(`  skip ${entryRel} (styles already imported)`)
  } else {
    console.log(`  note: no entry file detected; import '@umstack/core/css' and './${themeRel}' in your entry file.`)
  }

  if (plannedWrites === 0) {
    console.log('\nAlready initialized; nothing to change.')
  } else if (!parsed.write) {
    console.log('\nThis was a dry run. Run again with --write to apply these changes.')
  } else {
    console.log('\nInitialization complete. Toggle dark mode with: document.documentElement.dataset.theme = "dark"')
  }

  if (detected.missingPackages.length > 0) {
    console.log(`\nPackages not yet in package.json:\n  pnpm add ${detected.missingPackages.join(' ')}`)
  }

  return 0
}
