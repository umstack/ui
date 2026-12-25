import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type { JSXOpeningElement } from '@babel/types'
import { cliCatalog } from './catalog'
import { listProjectFiles, readUtf8File } from './files'
import { parseSource, walk } from './syntax'

const USAGE = 'Usage: library report [directory...] [--json] [--markdown] [--format <text|json|markdown>]'
const JS_FILE = /\.[cm]?[jt]sx?$/
const MARKUP_FILE = /\.(?:html|vue|svelte|[cm]?[jt]sx?)$/
const UMSTACK_ADAPTER = /^@umstack\/(react|remix|solid|vue|svelte|angular|web)(?:\/|$)/

export interface AppReport {
  name: string
  directory: string
  versions: Record<string, { declared?: string; installed?: string }>
  filesScanned: number
  components: Record<string, { count: number; props: Record<string, number>; files: string[] }>
}

export interface UsageSummary {
  apps: AppReport[]
  components: {
    name: string
    total: number
    apps: string[]
    props: Record<string, number>
  }[]
  versionDrift: {
    package: string
    versions: Record<string, string[]>
  }[]
}

interface ReportOptions {
  directories: string[]
  format: 'text' | 'json' | 'markdown'
}

function parseOptions(args: string[]): ReportOptions | { error: string } {
  const directories: string[] = []
  let format: 'text' | 'json' | 'markdown' = 'text'

  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? ''
    if (arg === '--json') format = 'json'
    else if (arg === '--markdown' || arg === '--md') format = 'markdown'
    else if (arg === '--format' || arg.startsWith('--format=')) {
      const value = arg === '--format' ? args[++i] : arg.slice('--format='.length)
      if (value !== 'text' && value !== 'json' && value !== 'markdown') {
        return { error: `Unknown format: ${value ?? '(missing)'}. Use text, json, or markdown.` }
      }
      format = value
    } else if (arg.startsWith('-')) {
      return { error: `Unknown option: ${arg}` }
    } else {
      directories.push(arg)
    }
  }

  return { directories: directories.length > 0 ? directories : ['.'], format }
}

function readAppVersions(root: string): { name: string; versions: Record<string, { declared?: string; installed?: string }> } {
  const versions: Record<string, { declared?: string; installed?: string }> = {}
  let name = basename(root)
  const manifestPath = join(root, 'package.json')
  if (existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        name?: string
        dependencies?: Record<string, string>
        devDependencies?: Record<string, string>
        peerDependencies?: Record<string, string>
      }
      if (typeof manifest.name === 'string' && manifest.name.trim()) name = manifest.name
      const merged = { ...manifest.peerDependencies, ...manifest.devDependencies, ...manifest.dependencies }
      for (const [pkg, spec] of Object.entries(merged)) {
        if (!pkg.startsWith('@umstack/')) continue
        versions[pkg] = { declared: spec }
      }
    } catch {
      // Ignore malformed manifest.
    }
  }

  for (const pkg of Object.keys(versions)) {
    const installedPath = join(root, 'node_modules', ...pkg.split('/'), 'package.json')
    if (!existsSync(installedPath)) continue
    try {
      const installed = JSON.parse(readFileSync(installedPath, 'utf8')) as { version?: unknown }
      if (typeof installed.version === 'string') versions[pkg]!.installed = installed.version
    } catch {
      // Ignore unreadable installed manifest.
    }
  }

  return { name, versions }
}

const knownComponents = new Set(cliCatalog.components)
const customElementToComponent = new Map(Object.entries(cliCatalog.customElements))

function recordUsage(
  components: AppReport['components'],
  name: string,
  props: string[],
  filePath: string,
) {
  let entry = components[name]
  if (!entry) {
    entry = { count: 0, props: {}, files: [] }
    components[name] = entry
  }
  entry.count += 1
  if (!entry.files.includes(filePath)) entry.files.push(filePath)
  for (const prop of props) {
    entry.props[prop] = (entry.props[prop] ?? 0) + 1
  }
}

function collectJsxProps(opening: JSXOpeningElement): string[] {
  const props: string[] = []
  for (const attribute of opening.attributes) {
    if (attribute.type !== 'JSXAttribute') continue
    const attrName = attribute.name.type === 'JSXIdentifier'
      ? attribute.name.name
      : `${attribute.name.namespace.name}:${attribute.name.name.name}`
    props.push(attrName)
    if (
      attrName === 'setup'
      && attribute.value?.type === 'JSXExpressionContainer'
      && attribute.value.expression.type === 'ObjectExpression'
    ) {
      for (const property of attribute.value.expression.properties) {
        if (property.type !== 'ObjectProperty' || property.computed) continue
        const key = property.key.type === 'Identifier'
          ? property.key.name
          : property.key.type === 'StringLiteral'
            ? property.key.value
            : undefined
        if (key) props.push(`setup.${key}`)
      }
    }
  }
  return props
}

function scanJsxFile(path: string, source: string, components: AppReport['components']) {
  if (!source.includes('@umstack/')) return
  const parsed = parseSource(path, source)
  if (!parsed.ok) return

  const namedImports = new Map<string, string>()
  const namespaces = new Set<string>()

  for (const statement of parsed.file.program.body) {
    if (statement.type !== 'ImportDeclaration' || !UMSTACK_ADAPTER.test(statement.source.value)) continue
    for (const specifier of statement.specifiers) {
      if (specifier.type === 'ImportNamespaceSpecifier') {
        namespaces.add(specifier.local.name)
      } else if (specifier.type === 'ImportSpecifier') {
        const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
        const normalized = imported.replace(/^Um(?=[A-Z])/, '')
        if (knownComponents.has(normalized) || /^[A-Z]/.test(normalized)) {
          namedImports.set(specifier.local.name, normalized)
        }
      }
    }
  }

  if (namedImports.size === 0 && namespaces.size === 0) return

  walk(parsed.file, node => {
    if (node.type !== 'JSXOpeningElement') return
    let componentName: string | undefined
    if (node.name.type === 'JSXIdentifier') {
      componentName = namedImports.get(node.name.name)
    } else if (node.name.type === 'JSXMemberExpression' && node.name.object.type === 'JSXIdentifier' && namespaces.has(node.name.object.name)) {
      const candidate = node.name.property.name.replace(/^Um(?=[A-Z])/, '')
      if (/^[A-Z]/.test(candidate)) componentName = candidate
    }
    if (!componentName) return
    recordUsage(components, componentName, collectJsxProps(node), path)
  })
}

function scanCustomElements(path: string, source: string, components: AppReport['components']) {
  if (!source.includes('<um-')) return
  const tagPattern = /<(um-[a-z0-9-]+)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^'">])*)\/?>/g
  for (const match of source.matchAll(tagPattern)) {
    const [, tag, rawAttrs = ''] = match
    if (!tag) continue
    const componentName = customElementToComponent.get(tag)
    if (!componentName) continue
    const attrs: string[] = []
    const stripped = rawAttrs.replace(/=\s*(?:"[^"]*"|'[^']*'|\{[^}]*\})/g, '')
    for (const attrMatch of stripped.matchAll(/(?:^|\s)([:[(@]?[A-Za-z_][\w:.-]*[\])]?)/g)) {
      const attr = attrMatch[1]?.replace(/^[[(]+|[\])]+$/g, '').replace(/^[:@]/, '')
      if (attr) attrs.push(attr)
    }
    recordUsage(components, componentName, attrs, path)
  }
}

export function scanApp(root: string): AppReport {
  const { name, versions } = readAppVersions(root)
  const files = listProjectFiles(root).filter(path => MARKUP_FILE.test(path))
  const components: AppReport['components'] = {}

  for (const path of files) {
    const source = readUtf8File(join(root, path))
    if (!source) continue
    if (JS_FILE.test(path)) scanJsxFile(path, source, components)
    scanCustomElements(path, source, components)
  }

  const sortedComponents = Object.fromEntries(
    Object.entries(components)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([comp, info]) => [
        comp,
        {
          count: info.count,
          props: Object.fromEntries(Object.entries(info.props).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
          files: info.files.sort(),
        },
      ]),
  )

  return { name, directory: root, versions, filesScanned: files.length, components: sortedComponents }
}

export function buildUsageSummary(roots: string[]): UsageSummary {
  const apps = roots.map(scanApp)
  const byComponent = new Map<string, { total: number; apps: Set<string>; props: Record<string, number> }>()
  const versionsByPackage = new Map<string, Map<string, string[]>>()

  for (const app of apps) {
    for (const [pkg, info] of Object.entries(app.versions)) {
      const version = info.installed ?? info.declared ?? 'unknown'
      let map = versionsByPackage.get(pkg)
      if (!map) {
        map = new Map()
        versionsByPackage.set(pkg, map)
      }
      const list = map.get(version) ?? []
      list.push(app.name)
      map.set(version, list)
    }

    for (const [name, data] of Object.entries(app.components)) {
      let agg = byComponent.get(name)
      if (!agg) {
        agg = { total: 0, apps: new Set(), props: {} }
        byComponent.set(name, agg)
      }
      agg.total += data.count
      agg.apps.add(app.name)
      for (const [prop, count] of Object.entries(data.props)) {
        agg.props[prop] = (agg.props[prop] ?? 0) + count
      }
    }
  }

  const components = [...byComponent.entries()]
    .map(([name, data]) => ({
      name,
      total: data.total,
      apps: [...data.apps].sort(),
      props: Object.fromEntries(Object.entries(data.props).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))),
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))

  const versionDrift = [...versionsByPackage.entries()]
    .filter(([, map]) => map.size > 1)
    .map(([pkg, map]) => ({ package: pkg, versions: Object.fromEntries(map) }))
    .sort((a, b) => a.package.localeCompare(b.package))

  return { apps, components, versionDrift }
}

function formatText(summary: UsageSummary): string {
  const lines: string[] = []
  lines.push('umstack usage report')
  lines.push('')
  lines.push('Apps:')
  for (const app of summary.apps) {
    const pkgs = Object.entries(app.versions)
      .map(([pkg, info]) => `${pkg}@${info.installed ?? info.declared ?? '?'}`)
      .join(', ') || 'no @umstack/* in package.json'
    const totalUsages = Object.values(app.components).reduce((sum, c) => sum + c.count, 0)
    lines.push(`  ${app.name} (${app.filesScanned} files, ${Object.keys(app.components).length} components, ${totalUsages} usages)`)
    lines.push(`    packages: ${pkgs}`)
  }

  lines.push('')
  if (summary.components.length === 0) {
    lines.push('Components: none found.')
  } else {
    lines.push('Components:')
    for (const item of summary.components) {
      const topProps = Object.entries(item.props).slice(0, 6).map(([p, c]) => `${p}(${c})`).join(', ') || 'none'
      lines.push(`  ${item.name.padEnd(20)} ${String(item.total).padStart(4)}  apps: ${item.apps.join(', ')}  props: ${topProps}`)
    }
  }

  if (summary.versionDrift.length > 0) {
    lines.push('')
    lines.push('Version drift across apps:')
    for (const drift of summary.versionDrift) {
      const detail = Object.entries(drift.versions).map(([ver, appList]) => `${ver} (${appList.join(', ')})`).join(' vs ')
      lines.push(`  ${drift.package}: ${detail}`)
    }
  }
  return lines.join('\n')
}

function formatMarkdown(summary: UsageSummary): string {
  const lines: string[] = ['# umstack Usage Report', '', '## Apps', '', '| App | Packages | Files | Components |', '| --- | --- | ---: | ---: |']
  for (const app of summary.apps) {
    const pkgs = Object.entries(app.versions)
      .map(([pkg, info]) => `\`${pkg}@${info.installed ?? info.declared ?? '?'}\``)
      .join(', ') || '—'
    lines.push(`| ${app.name} | ${pkgs} | ${app.filesScanned} | ${Object.keys(app.components).length} |`)
  }
  lines.push('', '## Components', '')
  if (summary.components.length === 0) {
    lines.push('No umstack components found.')
  } else {
    lines.push('| Component | Usages | Apps | Top props |', '| --- | ---: | --- | --- |')
    for (const item of summary.components) {
      const topProps = Object.entries(item.props).slice(0, 6).map(([p, c]) => `\`${p}\` (${c})`).join(', ') || '—'
      lines.push(`| \`${item.name}\` | ${item.total} | ${item.apps.join(', ')} | ${topProps} |`)
    }
  }
  if (summary.versionDrift.length > 0) {
    lines.push('', '## Version Drift', '')
    for (const drift of summary.versionDrift) {
      const detail = Object.entries(drift.versions).map(([ver, appList]) => `\`${ver}\` (${appList.join(', ')})`).join(' vs ')
      lines.push(`- \`${drift.package}\`: ${detail}`)
    }
  }
  return lines.join('\n')
}

/** Reports which apps use which umstack components, props, and package versions. */
export function report(args: string[]): number {
  const parsed = parseOptions(args)
  if ('error' in parsed) {
    console.error(parsed.error)
    console.error(USAGE)
    return 1
  }

  const roots: string[] = []
  for (const dir of parsed.directories) {
    const full = resolve(process.cwd(), dir)
    if (!statSync(full, { throwIfNoEntry: false })?.isDirectory()) {
      console.error(`Not a directory: ${dir}`)
      return 1
    }
    roots.push(full)
  }

  const summary = buildUsageSummary(roots)
  if (parsed.format === 'json') console.log(JSON.stringify(summary, null, 2))
  else if (parsed.format === 'markdown') console.log(formatMarkdown(summary))
  else console.log(formatText(summary))
  return 0
}
