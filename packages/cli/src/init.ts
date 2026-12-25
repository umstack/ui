import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { cliCatalog } from './catalog'
import { applyEdits } from './edits'
import { EDITABLE_ENTRY, importPath, planEntry } from './entry'
import type { EntryPlan } from './entry'
import { dependenciesOf, isInside, readJsonObject, readTextFile, uncommittedWork } from './files'
import { findLockfile, installCommand } from './installed'
import { findStyleImports } from './styles'
import { buildThemeCss, parseAccent } from './theme'

const USAGE = `Usage: library init [directory] [--write] [--adapter <name>] [--accent <hex>] [--entry <file>] [--theme-file <file>] [--allow-dirty]`
const ADAPTERS = ['web', 'react', 'remix', 'vue', 'svelte', 'solid', 'angular']
/** The adapter for a framework that the project already uses. Remix comes first, as its projects may also hold React. */
const FRAMEWORKS = [['@remix-run/component', 'remix'], ['react', 'react'], ['vue', 'vue'], ['svelte', 'svelte'], ['solid-js', 'solid'], ['@angular/core', 'angular']] as const

const SCRIPT_ENTRIES = [
  // Files that a framework gives a fixed role come before files that are only named by habit.
  'app/layout', 'src/app/layout', 'app/root', 'pages/_app', 'src/pages/_app',
  'src/main', 'src/index', 'src/entry', 'src/app',
].flatMap(name => ['tsx', 'ts', 'jsx', 'js'].map(extension => `${name}.${extension}`))
const STYLE_ENTRIES = ['src/styles.css', 'src/index.css', 'src/style.css', 'src/app.css']

interface InitOptions {
  directory: string
  write: boolean
  allowDirty: boolean
  adapter: string | undefined
  accent: string
  entry: string | undefined
  themeFile: string | undefined
}

function parseOptions(args: string[]): InitOptions | { error: string } {
  let parsed
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        write: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        'allow-dirty': { type: 'boolean' },
        adapter: { type: 'string' },
        accent: { type: 'string' },
        entry: { type: 'string' },
        'theme-file': { type: 'string' },
      },
    })
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
  const { values, positionals } = parsed
  if (positionals.length > 1) return { error: 'Pass one directory at a time.' }
  for (const [name, value] of Object.entries(values)) if (value === '') return { error: `Missing value for --${name}` }
  if (values.adapter !== undefined && !ADAPTERS.includes(values.adapter)) {
    return { error: `Unknown adapter: ${values.adapter}\nAvailable: ${ADAPTERS.join(', ')}` }
  }
  const accent = parseAccent(values.accent ?? '006fee')
  if (accent === undefined) {
    return { error: `Invalid --accent color "${values.accent}". Use a hex color with 3 or 6 digits, such as 2563eb or "#2563eb".` }
  }
  return {
    directory: positionals[0] ?? '.',
    write: values.write === true && values['dry-run'] !== true,
    allowDirty: values['allow-dirty'] === true,
    adapter: values.adapter,
    accent,
    entry: values.entry,
    themeFile: values['theme-file'],
  }
}

function chooseAdapter(dependencies: Map<string, string>): string {
  return ADAPTERS.find(id => dependencies.has(`@umstack/${id}`))
    ?? FRAMEWORKS.find(([framework]) => dependencies.has(framework))?.[1]
    ?? 'web'
}

function missingPackages(adapter: string, dependencies: Map<string, string>): string[] {
  const peers = Object.entries(cliCatalog.packages[`@umstack/${adapter}`]?.peerDependencies ?? {})
  return [
    ...['@umstack/core', `@umstack/${adapter}`].filter(name => !dependencies.has(name)),
    ...peers.filter(([name]) => name !== '@umstack/core' && !dependencies.has(name)).map(([name, range]) => `${name}@${range}`),
  ]
}

interface Plan {
  adapter: string
  theme: { path: string; exists: boolean }
  /** The file that loads the styles and how to change it. */
  entry: { path: string; source: string; change: EntryPlan } | undefined
  /** Specifiers a person must import, because no file here can be changed safely. */
  byHand: string[]
  missing: string[]
}

function plan(root: string, options: InitOptions): Plan | { error: string } {
  const manifest = readJsonObject(join(root, 'package.json'))
  if (manifest.kind === 'missing') return { error: `There is no package.json in ${options.directory}. Run init in the folder of the application.` }
  if (manifest.kind === 'invalid') return { error: `package.json cannot be read: ${manifest.reason}` }
  const dependencies = dependenciesOf(manifest.value, 'peerDependencies', 'devDependencies', 'dependencies')
  const adapter = options.adapter ?? chooseAdapter(dependencies)

  const hasSource = statSync(join(root, 'src'), { throwIfNoEntry: false })?.isDirectory() === true
  const themeTarget = resolve(root, options.themeFile ?? (hasSource ? 'src/styles/umstack-theme.css' : 'styles/umstack-theme.css'))
  if (!isInside(root, themeTarget)) return { error: `The theme file must be in ${options.directory}: ${options.themeFile}` }
  if (!themeTarget.endsWith('.css')) return { error: `The theme file must end with .css: ${options.themeFile}` }
  const inProject = (path: string): string => relative(root, path).split(sep).join('/')
  const theme = { path: inProject(themeTarget), exists: existsSync(themeTarget) }

  let entryPath: string | undefined
  if (options.entry !== undefined) {
    const target = resolve(root, options.entry)
    if (!statSync(target, { throwIfNoEntry: false })?.isFile()) return { error: `Entry file not found: ${options.entry}` }
    if (!EDITABLE_ENTRY.test(target)) return { error: `init can change scripts and .css files, not ${options.entry}. Leave out --entry to see which lines to add.` }
    entryPath = inProject(target)
  }

  const loaded = findStyleImports(root, theme.path)
  const styleFiles = adapter === 'web' ? [...loaded.web, ...loaded.core] : [...loaded.core, ...loaded.web]
  const styles = styleFiles.length > 0 ? undefined : adapter === 'web' ? '@umstack/web' : '@umstack/core/css'
  const needsTheme = loaded.theme.length === 0
  if (entryPath === undefined) {
    // Next to imports that are already there. Angular only bundles the styles that angular.json names.
    const candidates = adapter === 'angular' ? STYLE_ENTRIES : [...SCRIPT_ENTRIES, ...STYLE_ENTRIES]
    entryPath = styleFiles.length > 0
      ? styleFiles.find(path => EDITABLE_ENTRY.test(path))
      : candidates.find(path => statSync(join(root, path), { throwIfNoEntry: false })?.isFile())
  }

  const result: Plan = { adapter, theme, entry: undefined, byHand: [], missing: missingPackages(adapter, dependencies) }
  if (styles === undefined && !needsTheme) return result
  if (entryPath === undefined) {
    return { ...result, byHand: [...styles ? [styles] : [], ...needsTheme ? [theme.path] : []] }
  }
  if (!isInside(root, join(root, entryPath))) return { error: `${entryPath} leads out of ${options.directory}. The entry file must be in the project.` }
  const file = readTextFile(join(root, entryPath))
  if (file.kind !== 'text') return { error: `${entryPath} cannot be read: ${file.kind === 'binary' ? 'it is not UTF-8 text' : file.reason}` }
  // Stylesheets cannot load the custom elements, only their styles.
  const styleModule = styles && entryPath.endsWith('.css') ? '@umstack/core/css' : styles
  const change = planEntry(entryPath, file.text, { styles: styleModule, theme: needsTheme ? importPath(entryPath, theme.path) : undefined })
  if ('error' in change) return { error: `${entryPath}: ${change.error}` }
  return { ...result, entry: { path: entryPath, source: file.text, change } }
}

/** Sets up the shared styles and a theme file. Shows the changes unless `--write` is given. */
export function init(args: string[]): number {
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
  const planned = plan(root, options)
  if ('error' in planned) {
    console.error(`${planned.error}\nNo files were changed.`)
    return 1
  }

  const { theme, entry } = planned
  if (options.write && entry && !options.allowDirty) {
    const problem = uncommittedWork(root, entry.path)
    if (problem) {
      console.error(`${problem} No files were changed.`)
      console.error('Commit your work first, or pass --allow-dirty to write anyway.')
      return 1
    }
  }

  console.log(`umstack init, adapter: @umstack/${planned.adapter}`)
  if (theme.exists) {
    console.log(`  skip ${theme.path} (already exists)`)
  } else if (options.write) {
    mkdirSync(dirname(join(root, theme.path)), { recursive: true })
    writeFileSync(join(root, theme.path), buildThemeCss(options.accent), { flag: 'wx' })
    console.log(`  created ${theme.path}`)
  } else {
    console.log(`  would create ${theme.path}`)
  }

  if (entry) {
    if (options.write) writeFileSync(join(root, entry.path), applyEdits(entry.source, entry.change.edits))
    console.log(`  ${options.write ? 'updated' : 'would update'} ${entry.path}`)
    for (const line of entry.change.lines) console.log(`      + ${line}`)
  } else if (planned.byHand.length > 0) {
    console.log('\nLoad these in the file where your application starts, in this order:')
    for (const specifier of planned.byHand) console.log(`  ${specifier}`)
  } else {
    console.log('  skip the imports (the styles and the theme are already loaded)')
  }

  if (theme.exists && !entry) console.log('\nNothing to change.')
  else if (!options.write) console.log('\nThis was a preview. Run it again with --write to change the files.')
  else console.log('\nDone. For the dark theme, set data-theme="dark" on the <html> element.')

  if (planned.missing.length > 0) {
    console.log(`\nNot in package.json yet:\n  ${installCommand(findLockfile(root)?.manager, ...planned.missing)}`)
  }
  return 0
}
