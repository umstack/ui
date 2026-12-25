// Lists what a change does to the public API of the publishable packages: exports, props, types, signatures and
// `--um-*` tokens. It reads the sources of two revisions with the TypeScript parser and does not build anything.
//
// Usage: node scripts/api-diff.mjs --base <git-ref> [--head <git-ref>] [--json]
//        Without --head it compares with the files in the working tree.
//
// It compares what the source says. A type that is only inferred, such as the result of a function without a written
// return type, is not visible here; the report counts those functions.

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { posix, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const repoRoot = resolve(import.meta.dirname, '..')
const ts = createRequire(resolve(repoRoot, 'packages/core/package.json'))('typescript')
const printer = ts.createPrinter({ removeComments: true })
const SOURCE = /\.(?:ts|tsx|vue|svelte)$/

/* ── Reading a file ─────────────────────────────── */

/** The parts of a component file that TypeScript can read, and the framework it is written for. */
function scriptOf(path, text) {
  if (!/\.(?:vue|svelte)$/.test(path)) return { code: text }
  const scripts = [...text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
  return {
    code: scripts.map(([, , code]) => code).join('\n'),
    component: path.endsWith('.vue') ? 'vue' : 'svelte',
    generics: scripts.map(([, attributes]) => /\bgenerics="([^"]*)"/.exec(attributes)?.[1]).find(Boolean),
  }
}

const has = (node, kind) => node.modifiers?.some(modifier => modifier.kind === kind) ?? false

function readFile(path, text) {
  const { code, component, generics } = scriptOf(path, text)
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const file = { path, source, component, generics, declarations: new Map(), imports: new Map(), exports: new Map(), stars: [] }
  const declare = (name, node) => file.declarations.set(name, [...file.declarations.get(name) ?? [], node])

  for (const node of source.statements) {
    const from = node.moduleSpecifier?.text
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause
      if (clause?.name) file.imports.set(clause.name.text, { from, name: 'default' })
      if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        for (const item of clause.namedBindings.elements) file.imports.set(item.name.text, { from, name: (item.propertyName ?? item.name).text })
      }
    } else if (ts.isExportDeclaration(node)) {
      if (!node.exportClause) file.stars.push(from)
      else if (ts.isNamespaceExport(node.exportClause)) file.exports.set(node.exportClause.name.text, { from, name: '*' })
      else for (const item of node.exportClause.elements) {
        file.exports.set(item.name.text, { from, name: (item.propertyName ?? item.name).text, typeOnly: node.isTypeOnly || item.isTypeOnly })
      }
    } else if (ts.isExportAssignment(node)) {
      declare('default', node)
      file.exports.set('default', { name: 'default' })
    } else {
      const names = ts.isVariableStatement(node)
        ? node.declarationList.declarations.map(item => [item.name.getText(source), item])
        : node.name ? [[node.name.text, node]] : []
      for (const [name, declaration] of names) {
        declare(name, declaration)
        if (has(node, ts.SyntaxKind.ExportKeyword)) file.exports.set(has(node, ts.SyntaxKind.DefaultKeyword) ? 'default' : name, { name })
      }
    }
  }
  if (component) file.exports.set('default', { name: '<component>' })
  return file
}

/* ── Describing a declaration ───────────────────── */

const print = (node, file) => printer.printNode(ts.EmitHint.Unspecified, node, file.source).replace(/\s+/g, ' ').replace(/;\s*}/g, ' }').trim()
const nameOf = (node, file) => node.name ? print(node.name, file) : ''
const isFunction = node => node && (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isMethodDeclaration(node))
const isPrivate = node => has(node, ts.SyntaxKind.PrivateKeyword) || has(node, ts.SyntaxKind.ProtectedKeyword) || (node.name && ts.isPrivateIdentifier(node.name))

/** `(params): result` without the body and without the names that a destructured parameter takes out. */
function signature(node, file) {
  const generics = node.typeParameters?.length ? `<${node.typeParameters.map(item => print(item, file)).join(', ')}>` : ''
  const parameters = node.parameters.map(item => {
    const name = ts.isIdentifier(item.name) ? item.name.text : 'props'
    const type = item.type ? print(item.type, file) : item.initializer ? `= ${print(item.initializer, file)}` : 'any'
    return `${item.dotDotDotToken ? '...' : ''}${name}${item.questionToken || item.initializer ? '?' : ''}: ${type}`
  })
  return `${generics}(${parameters.join(', ')})${node.type ? `: ${print(node.type, file)}` : ''}`
}

/** The members of an interface or a type literal, by name. */
function typeMembers(nodes, file) {
  const members = Object.create(null)
  for (const node of nodes) {
    const name = nameOf(node, file) || (ts.isIndexSignatureDeclaration(node) ? '[index]' : '()')
    const text = print(node, file).replace(/;$/, '')
    members[name] = members[name] ? `${members[name]}; ${text}` : text
  }
  return members
}

function typeShape(type, file) {
  if (ts.isTypeLiteralNode(type)) return { text: '', members: typeMembers(type.members, file) }
  if (ts.isIntersectionTypeNode(type)) {
    const literals = type.types.filter(ts.isTypeLiteralNode)
    if (literals.length) {
      const rest = type.types.filter(item => !ts.isTypeLiteralNode(item)).map(item => print(item, file)).join(' & ')
      return { text: rest, members: typeMembers(literals.flatMap(item => [...item.members]), file) }
    }
  }
  return { text: print(type, file) }
}

/** What a call such as `input<Size>('md')` declares: a type when one is written, or else the value. */
const valueOf = (node, file) => node.type ? `: ${print(node.type, file)}`
  : !node.initializer ? ''
  : isFunction(node.initializer) ? signature(node.initializer, file)
  : ` = ${print(node.initializer, file)}`

const LIFECYCLE = /^(?:(?:dis)?connected|adopted|attributeChanged|connectedMove)Callback$|^ng(?:On|After|Do)[A-Z]/

function classMembers(node, file) {
  const members = Object.create(null)
  const add = (name, text) => { members[name] = members[name] ? `${members[name]}; ${text}` : text }
  for (const member of node.members) {
    if (isPrivate(member) || ts.isClassStaticBlockDeclaration(member)) continue
    const name = nameOf(member, file)
    // The browser or Angular calls these, not an application.
    if (LIFECYCLE.test(name) || ts.isConstructorDeclaration(member) && !member.parameters.length) continue
    const prefix = `${has(member, ts.SyntaxKind.StaticKeyword) ? 'static ' : ''}${has(member, ts.SyntaxKind.ReadonlyKeyword) ? 'readonly ' : ''}`
    if (ts.isConstructorDeclaration(member)) add('constructor', signature(member, file))
    else if (ts.isGetAccessor(member)) add(name, `get ${name}${member.type ? `: ${print(member.type, file)}` : ''}`)
    else if (ts.isSetAccessor(member)) add(name, `set ${name}${signature(member, file)}`)
    else if (ts.isMethodDeclaration(member)) add(name, `${prefix}${name}${signature(member, file)}`)
    else if (ts.isPropertyDeclaration(member)) add(name, `${prefix}${name}${member.questionToken ? '?' : ''}${valueOf(member, file)}`)
  }
  for (const decorator of ts.getDecorators(node) ?? []) {
    const options = ts.isCallExpression(decorator.expression) ? decorator.expression.arguments[0] : undefined
    if (!options || !ts.isObjectLiteralExpression(options)) continue
    for (const property of options.properties) {
      const name = nameOf(property, file)
      if (['selector', 'exportAs', 'inputs', 'outputs'].includes(name)) add(`@${name}`, print(property.initializer, file))
    }
  }
  return members
}

/** Defaults that a function takes from a destructured parameter, such as `{ size = 'md' }`. */
function defaults(pattern, file) {
  const members = Object.create(null)
  for (const item of pattern.elements) {
    if (item.initializer) members[`${print(item.propertyName ?? item.name, file)} (default)`] = print(item.initializer, file)
  }
  return members
}

function describeFunction(node, file) {
  const members = Object.create(null)
  for (const parameter of node.parameters) if (ts.isObjectBindingPattern(parameter.name)) Object.assign(members, defaults(parameter.name, file))
  return { kind: 'function', text: signature(node, file), members, inferred: !node.type, references: [node.type, ...node.parameters.map(item => item.type), ...node.typeParameters ?? []] }
}

/** The props, events, slots and exposed members that a Vue or Svelte file declares with macros and runes. */
function describeComponent(file) {
  const members = Object.create(null)
  const references = []
  const add = (group, type) => {
    if (!type) return
    references.push(type)
    const shape = typeShape(type, file)
    if (shape.text) members[group] = shape.text
    for (const [name, text] of Object.entries(shape.members ?? {})) members[group === 'props' ? name : `${group}: ${name}`] = text
  }
  const visit = node => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const [first, second] = node.arguments
      const type = node.typeArguments?.[0]
      const macro = node.expression.text
      if (macro === 'defineProps') type ? add('props', type) : first && (members.props = print(first, file))
      if (macro === 'defineEmits') type ? add('event', type) : first && (members.events = print(first, file))
      if (macro === 'defineSlots') add('slot', type)
      if (macro === 'defineExpose' && first) members.exposed = print(first, file)
      if (macro === 'defineModel') {
        const named = first && ts.isStringLiteralLike(first)
        members[`model: ${named ? first.text : 'modelValue'}`] = `${type ? print(type, file) : 'any'}${(named ? second : first) ? ` ${print(named ? second : first, file)}` : ''}`
        if (type) references.push(type)
      }
      if (macro === 'withDefaults' && second && ts.isObjectLiteralExpression(second)) {
        for (const item of second.properties) members[`${nameOf(item, file)} (default)`] = print(item.initializer ?? item, file)
      }
    }
    if (ts.isVariableDeclaration(node) && node.initializer?.getText(file.source).startsWith('$props(')) {
      add('props', node.type)
      if (ts.isObjectBindingPattern(node.name)) Object.assign(members, defaults(node.name, file))
    }
    ts.forEachChild(node, visit)
  }
  visit(file.source)
  return { kind: 'component', text: file.generics ? `<${file.generics}>` : '', members, references }
}

function describe(nodes, file) {
  const [node] = nodes
  const overloads = nodes.filter(ts.isFunctionDeclaration)
  if (overloads.length) {
    // The implementation of an overloaded function is not part of its type.
    const visible = overloads.length > 1 ? overloads.filter(item => !item.body) : overloads
    const parts = visible.map(item => describeFunction(item, file))
    return { ...parts[0], text: parts.map(part => part.text).join('; '), references: parts.flatMap(part => part.references) }
  }
  if (ts.isInterfaceDeclaration(node)) {
    const parts = nodes.filter(ts.isInterfaceDeclaration)
    const heritage = parts.flatMap(item => [...item.heritageClauses ?? []])
    return { kind: 'type', text: [node.typeParameters?.map(item => print(item, file)).join(', '), ...heritage.map(item => print(item, file))].filter(Boolean).join(' '), members: typeMembers(parts.flatMap(item => [...item.members]), file), references: parts }
  }
  if (ts.isTypeAliasDeclaration(node)) {
    const generics = node.typeParameters?.length ? `<${node.typeParameters.map(item => print(item, file)).join(', ')}> ` : ''
    const shape = typeShape(node.type, file)
    return { kind: 'type', ...shape, text: `${generics}${shape.text}`, references: [node] }
  }
  if (ts.isClassDeclaration(node)) {
    const members = classMembers(node, file)
    return {
      kind: 'class',
      text: (node.heritageClauses ?? []).map(item => print(item, file)).join(' '),
      members,
      references: [...node.heritageClauses ?? [], ...node.members.filter(item => !isPrivate(item)).flatMap(item => [item.type, ...item.parameters?.map(parameter => parameter.type) ?? [], ...item.initializer && ts.isCallExpression(item.initializer) ? item.initializer.typeArguments ?? [] : []])],
    }
  }
  if (ts.isVariableDeclaration(node)) {
    if (!node.type && isFunction(node.initializer)) return describeFunction(node.initializer, file)
    return { kind: 'value', text: valueOf(node, file), references: [node.type] }
  }
  return { kind: 'value', text: print(node, file), references: [] }
}

/** The names of the types that a declaration mentions. */
function mentioned(nodes) {
  const names = new Set()
  const first = name => ts.isIdentifier(name) ? name.text : first(name.left ?? name.expression)
  const visit = node => {
    if (ts.isTypeReferenceNode(node)) names.add(first(node.typeName))
    else if (ts.isExpressionWithTypeArguments(node) && ts.isIdentifier(node.expression)) names.add(node.expression.text)
    else if (ts.isTypeQueryNode(node)) names.add(first(node.exprName))
    ts.forEachChild(node, visit)
  }
  for (const node of nodes) if (node) visit(node)
  return names
}

/* ── Collecting a package ───────────────────────── */

function createProject(read) {
  const files = new Map()
  const open = path => {
    if (!files.has(path)) {
      const text = SOURCE.test(path) ? read(path) : null
      files.set(path, text == null ? null : readFile(path, text))
    }
    return files.get(path)
  }
  const locate = (from, spec) => {
    if (!spec?.startsWith('.')) return null
    const base = posix.join(posix.dirname(from), spec)
    const stem = base.replace(/\.(?:m?js|cjs)$/, '')
    return [base, `${stem}.ts`, `${stem}.tsx`, `${stem}/index.ts`, `${stem}/index.tsx`].find(path => open(path)) ?? null
  }
  /** Follows imports and re-exports to the file that declares the name. */
  const resolveName = (path, name, seen = new Set()) => {
    const file = open(path)
    if (!file || seen.has(`${path}#${name}`)) return null
    seen.add(`${path}#${name}`)
    if (file.component && name === 'default') return { file, name: '<component>' }
    const next = file.exports.get(name)
    if (next?.from) return follow(path, next, seen)
    const local = next?.name ?? name
    if (file.declarations.has(local)) return { file, name: local }
    if (file.imports.has(local)) return follow(path, file.imports.get(local), seen)
    for (const star of file.stars) {
      const target = locate(path, star)
      const found = target && exportsOf(target).has(name) && resolveName(target, name, seen)
      if (found) return found
    }
    return null
  }
  const follow = (path, { from, name }, seen) => {
    const target = locate(path, from)
    if (!target) return { external: `${name} from ${from}` }
    return name === '*' ? { external: `everything from ${target}` } : resolveName(target, name, seen)
  }
  const exportsOf = (path, seen = new Set()) => {
    const file = open(path)
    if (!file || seen.has(path)) return new Set()
    seen.add(path)
    const names = new Set(file.exports.keys())
    for (const star of file.stars) {
      const target = locate(path, star)
      if (!target) names.add(`* from ${star}`)
      else for (const name of exportsOf(target, seen)) if (name !== 'default') names.add(name)
    }
    return names
  }
  return { open, resolveName, exportsOf }
}

/** The names of `--um-*` custom properties that a stylesheet declares. */
export function extractCssTokens(css) {
  return [...new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--um-[\w-]+)\s*:/g)].map(([, name]) => name))].sort()
}

function sourceOf(reader, directory, subpath, target) {
  const file = typeof target === 'string' ? target : target?.import ?? target?.default ?? target?.types ?? target?.svelte
  if (!file || file.endsWith('.css')) return null
  const stem = file.replace(/^\.\/(?:dist|src)\//, '').replace(/\.(?:d\.ts|m?js|ts|svelte|vue)$/, '')
  const name = subpath === '.' ? 'index' : subpath.slice(2)
  return [stem, name].flatMap(item => ['ts', 'tsx', 'vue', 'svelte'].map(extension => `${directory}/src/${item}.${extension}`))
    .find(path => reader.read(path) != null) ?? null
}

/**
 * The public API of every publishable package:
 * `{ [package]: { entries: { [subpath]: names }, symbols: { [name]: { kind, text, members } }, tokens } }`.
 */
export function collectApiSnapshot(reader) {
  const snapshot = {}
  for (const directory of reader.listDir('packages').sort().map(name => `packages/${name}`)) {
    const text = reader.read(`${directory}/package.json`)
    if (!text) continue
    const manifest = JSON.parse(text)
    if (manifest.private) continue

    const project = createProject(reader.read)
    const entries = {}
    const symbols = Object.create(null)
    /** Public name by `file#name`, so that a symbol with several entries is described once. */
    const known = new Map()
    const queue = []
    const enter = (label, found) => {
      const id = found.external ?? `${found.file.path}#${found.name}`
      if (known.has(id)) return
      known.set(id, label)
      let key = label
      for (let copy = 2; key in symbols; copy++) key = `${label} (${copy})`
      if (found.external) {
        symbols[key] = { kind: 'external', text: found.external }
        return
      }
      const nodes = found.file.declarations.get(found.name)
      const { references, ...description } = found.name === '<component>' ? describeComponent(found.file) : describe(nodes, found.file)
      symbols[key] = description
      queue.push([found.file, mentioned(references)])
    }

    const targets = Object.entries(typeof manifest.exports === 'string' ? { '.': manifest.exports } : manifest.exports ?? {})
    for (const [subpath, target] of targets.sort(([a], [b]) => a < b ? -1 : 1)) {
      const path = sourceOf(reader, directory, subpath, target)
      const names = path ? [...project.exportsOf(path)].sort() : []
      entries[subpath] = names
      for (const name of names) enter(name === 'default' ? `default of ${subpath}` : name, project.resolveName(path, name) ?? { external: name })
    }
    for (const name of Object.keys(typeof manifest.bin === 'string' ? { [manifest.name]: manifest.bin } : manifest.bin ?? {})) entries[`command ${name}`] = []

    // A type can be part of the API without an export of its own, such as the props of a component.
    for (let item = queue.shift(); item; item = queue.shift()) {
      const [file, names] = item
      for (const name of names) {
        const found = project.resolveName(file.path, name)
        if (found && !found.external) enter(name, found)
      }
    }

    const css = reader.listDir(`${directory}/src/css`).filter(name => name.endsWith('.css'))
    const tokens = [...new Set(css.flatMap(name => extractCssTokens(reader.read(`${directory}/src/css/${name}`) ?? '')))].sort()
    snapshot[manifest.name] = { entries, symbols, tokens }
  }
  return snapshot
}

/* ── Comparing ──────────────────────────────────── */

const isRequired = text => /^(?:readonly )?(?:[\w$]+|'[^']*'|"[^"]*"): /.test(text)

/** `{ removed, changed, added }` between two snapshots. */
export function diffApiSnapshots(before, after) {
  const result = { removed: [], changed: [], added: [] }
  const keys = (a = {}, b = {}) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()

  for (const name of keys(before, after)) {
    const report = (list, kind, item, detail) => result[list].push({ package: name, kind, name: item, ...detail })
    const old = before[name]
    const now = after[name]
    if (!old || !now) {
      report(old ? 'removed' : 'added', 'package', name)
      continue
    }

    for (const entry of keys(old.entries, now.entries)) {
      if (!now.entries[entry]) report('removed', 'entry', entry)
      else if (!old.entries[entry]) report('added', 'entry', entry)
      else {
        for (const item of old.entries[entry]) if (!now.entries[entry].includes(item)) report('removed', 'export', entry === '.' ? item : `${entry}: ${item}`)
        for (const item of now.entries[entry]) if (!old.entries[entry].includes(item)) report('added', 'export', entry === '.' ? item : `${entry}: ${item}`)
      }
    }

    for (const symbol of keys(old.symbols, now.symbols)) {
      const a = old.symbols[symbol]
      const b = now.symbols[symbol]
      // Exports are reported above, and an internal type that comes or goes shows in what mentions it.
      if (!a || !b) continue
      if (a.kind !== b.kind) report('changed', 'export', symbol, { before: a.kind, after: b.kind })
      else if (a.text !== b.text) report('changed', a.kind, symbol, { before: a.text, after: b.text })
      for (const member of keys(a.members, b.members)) {
        const was = a.members?.[member]
        const is = b.members?.[member]
        const path = `${symbol}.${member}`
        if (was === is) continue
        // A default that comes or goes changes what an application gets, so it is never just an addition.
        if (was !== undefined && is !== undefined || member.endsWith('(default)')) report('changed', 'member', path, { before: was ?? 'none', after: is ?? 'none' })
        else if (is === undefined) report('removed', 'member', path, { before: was })
        else if (a.kind === 'type' && isRequired(is)) report('changed', 'member', path, { before: 'none', after: `${is} (required)` })
        else report('added', 'member', path, { after: is })
      }
    }

    for (const token of old.tokens) if (!now.tokens.includes(token)) report('removed', 'CSS token', token)
    for (const token of now.tokens) if (!old.tokens.includes(token)) report('added', 'CSS token', token)
  }
  return result
}

/** Functions whose return type is not written, and so not compared. A component always returns an element. */
export const countInferred = snapshot => Object.values(snapshot).flatMap(({ symbols }) => Object.entries(symbols))
  .filter(([name, { inferred }]) => inferred && !/^[A-Z]/.test(name)).length

/* ── Reporting ──────────────────────────────────── */

const LIMIT = 200

/** Text from a pull request as inline code: one line, cut, and unable to end the code or add a table or a link. */
function code(text) {
  const line = String(text).replace(/\s+/g, ' ').trim()
  const short = line.length > 240 ? `${line.slice(0, 240)}…` : line || ' '
  const fence = '`'.repeat(Math.max(0, ...[...short.matchAll(/`+/g)].map(([run]) => run.length)) + 1)
  return fence.length > 1 ? `${fence} ${short} ${fence}` : `\`${short}\``
}

export function formatMarkdown({ removed, changed, added }, { base, head = 'working tree', inferred = 0 } = {}) {
  const lines = ['## Public API changes']
  if (base) lines.push('', `From ${code(base)} to ${code(head)}.`)
  if (!removed.length && !changed.length && !added.length) lines.push('', 'No changes.')
  const section = (title, items) => {
    if (!items.length) return
    lines.push('', `### ${title} (${items.length})`)
    let group
    for (const item of items.slice(0, LIMIT)) {
      if (item.package !== group) lines.push('', `**${code(group = item.package)}**`, '')
      const detail = item.before !== undefined && item.after !== undefined ? `: ${code(item.before)} → ${code(item.after)}` : ''
      lines.push(`- ${item.kind} ${code(item.name)}${detail}`)
    }
    if (items.length > LIMIT) lines.push('', `And ${items.length - LIMIT} more. Run \`node scripts/api-diff.mjs --base <ref>\` to see all of them.`)
  }
  section('Removed: breaks applications that use it', removed)
  section('Changed: check whether applications still compile', changed)
  section('Added', added)
  if (inferred) lines.push('', `${inferred} public functions have no written return type. A change of their result is not listed.`)
  return `${lines.join('\n')}\n`
}

/* ── Revisions ──────────────────────────────────── */

function readWorkingTree(root = repoRoot) {
  return {
    listDir: path => { try { return readdirSync(resolve(root, path)) } catch { return [] } },
    read: path => {
      const absolute = resolve(root, path)
      return statSync(absolute, { throwIfNoEntry: false })?.isFile() ? readFileSync(absolute, 'utf8') : null
    },
  }
}

export function readRevision(ref, root = repoRoot) {
  const git = (args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 256 * 1024 * 1024 })
  const commit = git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).toString().trim()
  const files = git(['ls-tree', '-r', '-z', commit, '--', 'packages']).toString().split('\0').filter(Boolean)
    .map(line => { const [meta, path] = line.split('\t'); return { path, id: meta.split(' ')[2] } })
    .filter(({ path }) => /^packages\/[^/]+\/(?:package\.json$|src\/)/.test(path) && !path.includes('/__tests__/') && /\.(?:json|ts|tsx|vue|svelte|css)$/.test(path))
  const texts = new Map()
  const output = git(['cat-file', '--batch'], files.map(({ id }) => `${id}\n`).join(''))
  let offset = 0
  for (const { path } of files) {
    const end = output.indexOf(10, offset)
    const size = Number(output.subarray(offset, end).toString().split(' ')[2])
    texts.set(path, output.subarray(end + 1, end + 1 + size).toString('utf8'))
    offset = end + size + 2
  }
  return {
    listDir: path => [...new Set([...texts.keys()].filter(name => name.startsWith(`${path}/`)).map(name => name.slice(path.length + 1).split('/')[0]))],
    read: path => texts.get(path) ?? null,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined
  const base = option('--base')
  const head = option('--head')
  if (!base) {
    console.error('Usage: node scripts/api-diff.mjs --base <git-ref> [--head <git-ref>] [--json]')
    process.exit(1)
  }
  const after = collectApiSnapshot(head ? readRevision(head) : readWorkingTree())
  const diff = diffApiSnapshots(collectApiSnapshot(readRevision(base)), after)
  process.stdout.write(args.includes('--json') ? `${JSON.stringify(diff, null, 2)}\n` : formatMarkdown(diff, { base, head, inferred: countInferred(after) }))
}
