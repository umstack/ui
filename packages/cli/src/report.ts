import { realpathSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { countLabel, dependenciesOf, listProjectFiles, readJsonObject, readTextFile } from './files'
import { findInstalled } from './installed'
import { findUsage } from './usage'
import { printableRequest } from './versions'

const USAGE = 'Usage: library report [directory...] [--json] [--markdown]'
const SOURCE_FILE = /\.(?:html|vue|svelte|[cm]?[jt]sx?)$/
const PROPS_SHOWN = 6

interface PackageVersions {
  declared: string
  installed?: string
}

interface AppReport {
  name: string
  /** The directory as it was given, so the report does not show where it lies on this computer. */
  directory: string
  versions: Record<string, PackageVersions>
  filesScanned: number
  /** Files that could not be read or parsed. Their components are not in the numbers. */
  filesSkipped: string[]
  components: Record<string, { count: number; props: Record<string, number>; files: string[] }>
}

interface UsageSummary {
  apps: AppReport[]
  components: { name: string; total: number; apps: string[]; props: Record<string, number> }[]
  versionDrift: { package: string; versions: Record<string, string[]> }[]
}

type Format = 'text' | 'json' | 'markdown'

function parseOptions(args: string[]): { directories: string[]; format: Format } | { error: string } {
  const directories: string[] = []
  let format: Format = 'text'
  for (const arg of args) {
    if (arg === '--json') format = 'json'
    else if (arg === '--markdown') format = 'markdown'
    else if (arg.startsWith('-')) return { error: `Unknown option: ${arg}` }
    else directories.push(arg)
  }
  return { directories: directories.length > 0 ? directories : ['.'], format }
}

/** Counts names. A `Map`, because a prop may be called `constructor`. */
class Counter {
  readonly #counts = new Map<string, number>()

  add(name: string, count = 1): void {
    this.#counts.set(name, (this.#counts.get(name) ?? 0) + count)
  }

  /** Most used first. */
  toRecord(): Record<string, number> {
    return Object.fromEntries([...this.#counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)))
  }
}

function readVersions(root: string, manifest: Record<string, unknown>): Record<string, PackageVersions> {
  const declared = [...dependenciesOf(manifest, 'peerDependencies', 'devDependencies', 'dependencies')]
  return Object.fromEntries(declared
    .filter(([name]) => name.startsWith('@umstack/'))
    // Only the folder itself: a report must not read what lies above it.
    .map(([name, request]) => [name, { declared: printableRequest(request), installed: findInstalled(root, name, [root])?.version }]))
}

function scanApp(directory: string, root: string): AppReport {
  const manifest = readJsonObject(join(root, 'package.json'))
  const name = manifest.kind === 'object' && typeof manifest.value.name === 'string' ? manifest.value.name.trim() : ''
  const components = new Map<string, { count: number; props: Counter; files: Set<string> }>()
  const filesSkipped = manifest.kind === 'invalid' ? ['package.json'] : []

  const paths = listProjectFiles(root).filter(path => SOURCE_FILE.test(path))
  for (const path of paths) {
    const file = readTextFile(join(root, path))
    const usage = file.kind === 'text' ? findUsage(path, file.text) : undefined
    if (usage === undefined) filesSkipped.push(path)
    for (const { component, props } of usage ?? []) {
      let entry = components.get(component)
      if (!entry) components.set(component, entry = { count: 0, props: new Counter(), files: new Set() })
      entry.count++
      entry.files.add(path)
      for (const prop of new Set(props)) entry.props.add(prop)
    }
  }

  return {
    name: name || basename(root),
    directory,
    versions: manifest.kind === 'object' ? readVersions(root, manifest.value) : {},
    filesScanned: paths.length,
    filesSkipped,
    components: Object.fromEntries([...components]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([component, { count, props, files }]) => [component, { count, props: props.toRecord(), files: [...files] }])),
  }
}

const versionOf = ({ declared, installed }: PackageVersions): string => installed ?? declared

function summarize(apps: AppReport[]): UsageSummary {
  const components = new Map<string, { total: number; apps: string[]; props: Counter }>()
  const packages = new Map<string, Map<string, string[]>>()
  for (const app of apps) {
    for (const [name, versions] of Object.entries(app.versions)) {
      let users = packages.get(name)
      if (!users) packages.set(name, users = new Map())
      users.set(versionOf(versions), [...users.get(versionOf(versions)) ?? [], app.name])
    }
    for (const [name, { count, props }] of Object.entries(app.components)) {
      let entry = components.get(name)
      if (!entry) components.set(name, entry = { total: 0, apps: [], props: new Counter() })
      entry.total += count
      entry.apps.push(app.name)
      for (const [prop, uses] of Object.entries(props)) entry.props.add(prop, uses)
    }
  }
  return {
    apps,
    components: [...components]
      .map(([name, entry]) => ({ name, total: entry.total, apps: entry.apps.sort(), props: entry.props.toRecord() }))
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
    versionDrift: [...packages]
      .filter(([, versions]) => versions.size > 1)
      .map(([name, versions]) => ({ package: name, versions: Object.fromEntries(versions) }))
      .sort((a, b) => a.package.localeCompare(b.package)),
  }
}

/** The most used props and how many more there are. */
function mainProps(props: Record<string, number>, show: (name: string) => string): string {
  const all = Object.entries(props)
  const shown = all.slice(0, PROPS_SHOWN).map(([name, count]) => `${show(name)} (${count})`)
  return [...shown, ...all.length > PROPS_SHOWN ? [`${all.length - PROPS_SHOWN} more`] : []].join(', ')
}

function formatText({ apps, components, versionDrift }: UsageSummary): string {
  const lines = ['umstack usage report', '', 'Apps:']
  for (const app of apps) {
    const uses = Object.values(app.components).reduce((sum, item) => sum + item.count, 0)
    lines.push(`  ${app.name} (${countLabel(app.filesScanned, 'file')}, ${countLabel(Object.keys(app.components).length, 'component')}, ${countLabel(uses, 'use')})`)
    lines.push(`    packages: ${Object.entries(app.versions).map(([name, versions]) => `${name}@${versionOf(versions)}`).join(', ') || 'no @umstack/* in package.json'}`)
    if (app.filesSkipped.length > 0) lines.push(`    not counted, could not be read: ${app.filesSkipped.join(', ')}`)
  }
  lines.push('', components.length === 0 ? 'Components: none found.' : 'Components:')
  const width = Math.max(...components.map(item => item.name.length))
  for (const item of components) {
    lines.push(`  ${item.name.padEnd(width)}  ${String(item.total).padStart(4)}  apps: ${item.apps.join(', ')}  props: ${mainProps(item.props, name => name) || 'none'}`)
  }
  if (versionDrift.length > 0) {
    lines.push('', 'Different versions:')
    for (const drift of versionDrift) {
      lines.push(`  ${drift.package}: ${Object.entries(drift.versions).map(([version, users]) => `${version} (${users.join(', ')})`).join(' and ')}`)
    }
  }
  return lines.join('\n')
}

function formatMarkdown({ apps, components, versionDrift }: UsageSummary): string {
  const text = (value: string): string => value.replace(/[\\|<>*_[\]`]/g, '\\$&')
  // A range such as `^18 || ^19` holds pipes, which end a table cell even inside code.
  const code = (value: string): string => `\`${value.replaceAll('|', '\\|')}\``
  const lines = ['# umstack usage report', '', '## Apps', '', '| App | Packages | Files | Components |', '| --- | --- | ---: | ---: |']
  for (const app of apps) {
    const packages = Object.entries(app.versions).map(([name, versions]) => code(`${name}@${versionOf(versions)}`)).join(', ')
    lines.push(`| ${text(app.name)} | ${packages || 'none'} | ${app.filesScanned} | ${Object.keys(app.components).length} |`)
  }
  const skipped = apps.filter(app => app.filesSkipped.length > 0)
  if (skipped.length > 0) lines.push('', 'Not counted, because these files could not be read:', '')
  for (const app of skipped) lines.push(`- ${text(app.name)}: ${app.filesSkipped.map(code).join(', ')}`)

  lines.push('', '## Components', '')
  if (components.length === 0) lines.push('No umstack components found.')
  else lines.push('| Component | Uses | Apps | Main props |', '| --- | ---: | --- | --- |')
  for (const item of components) {
    lines.push(`| ${code(item.name)} | ${item.total} | ${item.apps.map(text).join(', ')} | ${mainProps(item.props, code) || 'none'} |`)
  }
  if (versionDrift.length > 0) lines.push('', '## Different versions', '')
  for (const drift of versionDrift) {
    lines.push(`- ${code(drift.package)}: ${Object.entries(drift.versions).map(([version, users]) => `${code(version)} (${users.map(text).join(', ')})`).join(' and ')}`)
  }
  return lines.join('\n')
}

/** Reports which applications use which components, props and package versions. */
export function report(args: string[]): number {
  const options = parseOptions(args)
  if ('error' in options) {
    console.error(options.error)
    console.error(USAGE)
    return 1
  }

  const roots = new Map<string, string>()
  for (const directory of options.directories) {
    const root = resolve(process.cwd(), directory)
    if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
      console.error(`Not a directory: ${directory}`)
      return 1
    }
    const real = realpathSync(root)
    if (!roots.has(real)) roots.set(real, directory)
  }

  const apps = [...roots].map(([root, directory]) => scanApp(directory, root))
  const names = apps.map(app => app.name)
  for (const app of apps) if (names.indexOf(app.name) !== names.lastIndexOf(app.name)) app.name += ` (${app.directory})`
  const summary = summarize(apps)
  const format = { json: (value: UsageSummary) => JSON.stringify(value, null, 2), markdown: formatMarkdown, text: formatText }[options.format]
  console.log(format(summary))
  return 0
}
