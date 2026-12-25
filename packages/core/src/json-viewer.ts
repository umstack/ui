import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { inlineArrowStep } from './direction.js'
import { foldSearchText } from './search-text.js'
import { h, lastResult } from './view.js'
import type { View, ViewElement } from './view.js'
import { copyButtonView, statusView, ViewController } from './view-controller.js'
import type { ViewState } from './view-controller.js'

export interface JsonViewerLabels {
  tree: string
  search: string
  searchPlaceholder: string
  clearSearch: string
  expandAll: string
  collapseAll: string
  copy: string
  copied: string
  copyFailed: string
  invalidJson: string
  empty: string
  noMatches: string
  circular: string
  items: (count: number) => string
  keys: (count: number) => string
  matches: (count: number) => string
  /** Shown when the data has more entries than `maxNodes`, or is nested too deeply. */
  truncated: (shown: number) => string
}

export interface JsonViewerOptions {
  /** Any value. Ignored when `source` is provided. Pass a new object when the data changes. */
  value?: unknown
  /** Untrusted JSON text. Numbers and the order of keys stay exactly as written. A mistake in it shows a message. */
  source?: string
  /** Accessible name for the viewer region and tree. */
  label?: string
  /** Initial depth to expand when uncontrolled. Defaults to 2. */
  defaultExpandDepth?: number
  /** Controlled list of expanded JSON paths (e.g. `["$", "$.user"]`). */
  expandedPaths?: readonly string[]
  /** Uncontrolled initial list of expanded paths (overrides `defaultExpandDepth`). */
  defaultExpandedPaths?: readonly string[]
  onExpandedPathsChange?: (paths: string[]) => void
  /** Show the search input. Defaults to true. */
  searchable?: boolean
  /** Show the Copy JSON button. Defaults to true. */
  copyable?: boolean
  /** Name of the root node. It has no name by default. */
  rootName?: string
  /** Sort object keys alphabetically. Defaults to false. */
  sortKeys?: boolean
  /** Most entries to show. The outer levels come first, and a notice tells when there are more. Defaults to 10,000. */
  maxNodes?: number
  onCopy?: (json: string) => void
  labels?: Partial<JsonViewerLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export type JsonValueKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' | 'undefined' | 'circular'

export interface JsonTreeNode {
  path: string
  parentPath: string | undefined
  key: string | undefined
  depth: number
  kind: JsonValueKind
  preview: string
  summary: string
  expandable: boolean
  childCount: number
  children: JsonTreeNode[]
  setSize: number
  posInSet: number
}

export const jsonViewerLabels = /* @__PURE__ */ labelTable<JsonViewerLabels>(({ t }) => ({
  tree: t('jsonViewer.tree', 'JSON data'),
  search: t('jsonViewer.search', 'Search JSON'),
  searchPlaceholder: t('jsonViewer.searchPlaceholder', 'Search keys or values…'),
  clearSearch: t('jsonViewer.clearSearch', 'Clear search'),
  expandAll: t('jsonViewer.expandAll', 'Expand all'),
  collapseAll: t('jsonViewer.collapseAll', 'Collapse all'),
  copy: t('jsonViewer.copy', 'Copy JSON'),
  copied: t('jsonViewer.copied', 'Copied'),
  copyFailed: t('jsonViewer.copyFailed', 'Copy failed'),
  invalidJson: t('jsonViewer.invalidJson', 'Invalid JSON'),
  empty: t('jsonViewer.empty', 'No data.'),
  noMatches: t('jsonViewer.noMatches', 'No matching entries.'),
  circular: t('jsonViewer.circular', '[Circular]'),
  items: count => t('jsonViewer.items', { one: '{count} item', other: '{count} items' }, { count }),
  keys: count => t('jsonViewer.keys', { one: '{count} key', other: '{count} keys' }, { count }),
  matches: count => t('jsonViewer.matches', { one: '{count} match', other: '{count} matches' }, { count }),
  truncated: count => t('jsonViewer.truncated', 'Only the first {count} entries are shown. Copying includes all of them.', { count }),
}))

/** Deeper data cannot be read as a tree, and only hostile data has it. */
const MAX_DEPTH = 256
const DEFAULT_MAX_NODES = 10_000

/** A number of a JSON text as it was written, because `12345678901234567890` does not fit in a JavaScript number. */
class SourceNumber {
  constructor(readonly text: string) {}
}

/** An object of a JSON text, with its keys in the written order. As in `JSON.parse`, the last value of a repeated key wins. */
class SourceObject {
  readonly entries = new Map<string, unknown>()
}

const JSON_TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|[[\]{}:,]|[^\s"[\]{}:,]+/g

/** Reads a text that `JSON.parse` accepted already, so it has no mistakes. */
function readJson(source: string): unknown {
  type Container = unknown[] | SourceObject
  const parents: Container[] = []
  let current: Container | undefined
  let key: string | undefined
  let result: unknown
  const add = (value: unknown) => {
    if (!current) result = value
    else if (Array.isArray(current)) current.push(value)
    else {
      current.entries.set(key!, value)
      key = undefined
    }
  }
  for (const [token] of source.matchAll(JSON_TOKEN)) {
    if (token === '{' || token === '[') {
      const container = token === '{' ? new SourceObject() : []
      add(container)
      if (current) parents.push(current)
      current = container
    } else if (token === '}' || token === ']') {
      current = parents.pop()
    } else if (token[0] === '"') {
      const text = JSON.parse(token) as string
      if (current instanceof SourceObject && key === undefined) key = text
      else add(text)
    } else if (token === 'true' || token === 'false') add(token === 'true')
    else if (token === 'null') add(null)
    else if (token !== ':' && token !== ',') add(new SourceNumber(token))
  }
  return result
}

/** Reads the data to show from the options. */
export function resolveJsonInput(options: Pick<JsonViewerOptions, 'value' | 'source'>): { ok: true; value: unknown } | { ok: false; error: string } {
  if (options.source === undefined) return { ok: true, value: options.value }
  if (!options.source.trim()) return { ok: true, value: undefined }
  try {
    JSON.parse(options.source)
  } catch (error) {
    return { ok: false, error: (error as Error).message }
  }
  return { ok: true, value: readJson(options.source) }
}

function childPath(path: string, key: string, inArray: boolean): string {
  if (inArray) return `${path}[${key}]`
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`
}

function describePrimitive(value: unknown): { kind: JsonValueKind; preview: string } {
  if (value === null) return { kind: 'null', preview: 'null' }
  if (value instanceof SourceNumber) return { kind: 'number', preview: value.text }
  switch (typeof value) {
    case 'undefined': return { kind: 'undefined', preview: 'undefined' }
    case 'number': return { kind: 'number', preview: Object.is(value, -0) ? '-0' : String(value) }
    case 'bigint': return { kind: 'number', preview: `${value}n` }
    case 'boolean': return { kind: 'boolean', preview: String(value) }
    case 'function': return { kind: 'string', preview: `"[Function ${value.name || 'anonymous'}]"` }
    default: return { kind: 'string', preview: JSON.stringify(String(value)) }
  }
}

/** The parts of a list or object, or undefined for a single value. */
function childEntries(value: unknown, sortKeys: boolean | undefined): [key: string, value: unknown][] | undefined {
  if (value === null || typeof value !== 'object' || value instanceof SourceNumber) return
  if (Array.isArray(value)) return value.map((item, index) => [String(index), item])
  const entries = value instanceof SourceObject
    ? [...value.entries]
    : Object.keys(value).map((key): [string, unknown] => [key, (value as Record<string, unknown>)[key]])
  return sortKeys ? entries.sort(([a], [b]) => a.localeCompare(b, 'en')) : entries
}

/** The value that JSON would have for this one, for example the text of a Date. */
function jsonValue(value: unknown, key: string): unknown {
  const convert = value !== null && typeof value === 'object' && (value as { toJSON?: unknown }).toJSON
  return typeof convert === 'function' ? convert.call(value, key) as unknown : value
}

export interface JsonTree {
  root: JsonTreeNode
  allExpandablePaths: string[]
  /** Not every entry of the data is in the tree. */
  truncated: boolean
  /** Number of entries in the tree. */
  count: number
}

/** Builds a tree of plain data for display. It is safe for cycles, deep nesting, and huge data. */
export function buildJsonTree(
  value: unknown,
  options: { rootName?: string; sortKeys?: boolean; maxNodes?: number; labels?: Partial<JsonViewerLabels> } = {},
): JsonTree {
  const labels = jsonViewerLabels(options.labels)
  const maxNodes = Math.max(1, options.maxNodes ?? DEFAULT_MAX_NODES)
  interface Pending { node: JsonTreeNode; value: unknown; entries: [string, unknown][]; parent: Pending | undefined }
  const pending: Pending[] = []
  let count = 0
  let truncated = false

  const add = (key: string | undefined, raw: unknown, path: string, parent: Pending | undefined, setSize: number, posInSet: number): JsonTreeNode => {
    count++
    const current = jsonValue(raw, key ?? '')
    const base = { path, parentPath: parent?.node.path, key, depth: parent ? parent.node.depth + 1 : 0, setSize, posInSet }
    let ancestor = parent
    while (ancestor && ancestor.value !== current) ancestor = ancestor.parent
    if (ancestor && typeof current === 'object') {
      return { ...base, kind: 'circular', preview: labels.circular, summary: labels.circular, expandable: false, childCount: 0, children: [] }
    }
    const entries = childEntries(current, options.sortKeys)
    if (!entries) {
      const { kind, preview } = describePrimitive(current)
      return { ...base, kind, preview, summary: preview, expandable: false, childCount: 0, children: [] }
    }
    const isArray = Array.isArray(current)
    const [open, close] = isArray ? '[]' : '{}'
    const size = entries.length
    const node: JsonTreeNode = {
      ...base, kind: isArray ? 'array' : 'object', preview: open!, childCount: size, children: [],
      summary: size === 0 ? `${open}${close}` : `${open} ${(isArray ? labels.items : labels.keys)(size)} ${close}`,
      expandable: size > 0 && base.depth < MAX_DEPTH,
    }
    if (size > 0 && !node.expandable) truncated = true
    if (node.expandable) pending.push({ node, value: current, entries, parent })
    return node
  }

  const root = add(options.rootName, value, '$', undefined, 1, 1)
  // Level by level, so that one huge part at the start does not hide the parts after it.
  for (let index = 0; index < pending.length; index++) {
    const current = pending[index]!
    const { node, entries } = current
    for (let position = 0; position < entries.length; position++) {
      if (count >= maxNodes) {
        truncated = true
        break
      }
      const [key, child] = entries[position]!
      node.children.push(add(key, child, childPath(node.path, key, node.kind === 'array'), current, entries.length, position + 1))
    }
    if (node.children.length === 0) node.expandable = false
  }

  const allExpandablePaths: string[] = []
  const collect = (node: JsonTreeNode) => {
    if (node.expandable) allExpandablePaths.push(node.path)
    node.children.forEach(collect)
  }
  collect(root)
  return { root, allExpandablePaths, truncated, count }
}

/** Collects paths expanded up to `depth`. */
export function initialExpandedPaths(root: JsonTreeNode, depth: number): string[] {
  if (!root.expandable || root.depth >= depth) return []
  return [root.path, ...root.children.flatMap(child => initialExpandedPaths(child, depth))]
}

/** JSON text of any value. Cycles and BigInt become strings. Data that is nested too deeply gives an empty text. */
export function safeJsonStringify(value: unknown): string {
  const ancestors: unknown[] = []
  try {
    return JSON.stringify(value, function (this: unknown, _key, child: unknown) {
      if (typeof child === 'bigint') return `${child}n`
      if (child === null || typeof child !== 'object') return child
      // `this` holds the child, so everything after it belongs to another branch.
      while (ancestors.length > 0 && ancestors.at(-1) !== this) ancestors.pop()
      if (ancestors.includes(child)) return '[Circular]'
      ancestors.push(child)
      return child
    }, 2) ?? ''
  } catch (error) {
    if (error instanceof RangeError) return ''
    throw error
  }
}

/** What a search changes in the tree. */
interface JsonSearch {
  matched: ReadonlySet<JsonTreeNode>
  /** Entries with a match somewhere inside. */
  around: ReadonlySet<JsonTreeNode>
}

function searchTree(root: JsonTreeNode, query: string): JsonSearch | undefined {
  const needle = foldSearchText(query.trim())
  if (!needle) return
  const matched = new Set<JsonTreeNode>()
  const around = new Set<JsonTreeNode>()
  const scan = (node: JsonTreeNode): boolean => {
    let inside = false
    for (const child of node.children) if (scan(child)) inside = true
    if (inside) around.add(node)
    const hit = (node.key !== undefined && foldSearchText(node.key).includes(needle))
      || (node.childCount === 0 && foldSearchText(node.preview).includes(needle))
    if (hit) matched.add(node)
    return hit || inside
  }
  scan(root)
  return { matched, around }
}

interface JsonState extends ViewState {
  query: string
  expanded: ReadonlySet<string>
  /** Entries that the reader closed during this search, although they have a match inside. */
  closedInSearch: ReadonlySet<string>
  activePath: string
}

/** Everything between the data and the DOM. The controller also needs it to move the focus. */
interface JsonModel {
  tree: JsonTree | undefined
  search: JsonSearch | undefined
  visible: JsonTreeNode[]
  activePath: string
  isOpen: (node: JsonTreeNode) => boolean
}

function visibleNodes(root: JsonTreeNode, search: JsonSearch | undefined, isOpen: (node: JsonTreeNode) => boolean): JsonTreeNode[] {
  const result: JsonTreeNode[] = []
  const collect = (node: JsonTreeNode, all: boolean) => {
    const matched = all || !search || search.matched.has(node)
    if (!matched && !search.around.has(node)) return
    result.push(node)
    if (isOpen(node)) for (const child of node.children) collect(child, matched)
  }
  collect(root, false)
  return result
}

function nodeView(node: JsonTreeNode, open: boolean, active: boolean, matched: boolean): ViewElement {
  // An empty key, or one with spaces at its ends, cannot be seen without quotes.
  const key = node.key !== undefined && /^$|^\s|\s$|[\0-\x1f]/.test(node.key) ? JSON.stringify(node.key) : node.key
  const element = h(
    'div',
    {
      class: 'json-viewer-node', role: 'treeitem', tabindex: active ? 0 : -1,
      'aria-level': node.depth + 1, 'aria-setsize': node.setSize, 'aria-posinset': node.posInSet,
      'aria-expanded': node.expandable ? String(open) : undefined,
      'data-json-path': node.path, 'data-kind': node.kind, 'data-matched': matched ? 'true' : undefined,
      style: `--json-depth: ${node.depth}`,
    },
    h('span', { class: node.expandable ? 'json-viewer-toggle' : 'json-viewer-leaf-spacer', 'aria-hidden': 'true' }, node.expandable && (open ? '▾' : '▸')),
    key !== undefined && [h('span', { class: 'json-viewer-key' }, key), h('span', { class: 'json-viewer-punct' }, ': ')],
    h('span', { class: `json-viewer-value json-viewer-value-${node.kind}` }, node.summary),
  )
  return { ...element, key: node.path }
}

function createJsonView() {
  const resolve = lastResult((source: string | undefined, value: JsonValueHolder) => resolveJsonInput({ source, value: value.current }))
  const build = lastResult((
    resolved: { ok: true; value: unknown }, rootName: string | undefined, sortKeys: boolean | undefined, maxNodes: number | undefined, labels: JsonViewerLabels,
  ) => buildJsonTree(resolved.value, { rootName, sortKeys, maxNodes, labels }))
  const findIn = lastResult(searchTree)
  const rows = new WeakMap<JsonTreeNode, { open: boolean; active: boolean; matched: boolean; view: ViewElement }>()
  let holder = new JsonValueHolder(undefined)

  const rowOf = (node: JsonTreeNode, open: boolean, active: boolean, matched: boolean) => {
    const known = rows.get(node)
    if (known && known.open === open && known.active === active && known.matched === matched) return known.view
    const view = nodeView(node, open, active, matched)
    rows.set(node, { open, active, matched, view })
    return view
  }

  return (options: JsonViewerOptions, readState: (tree: JsonTree | undefined) => JsonState): { view: View; model: JsonModel } => {
    const labels = jsonViewerLabels(options.labels, options.i18n)
    if (!Object.is(holder.current, options.value)) holder = new JsonValueHolder(options.value)
    const resolved = resolve(options.source, holder)
    const hasData = resolved.ok && resolved.value !== undefined
    const tree = hasData ? build(resolved, options.rootName, options.sortKeys, options.maxNodes, labels) : undefined
    const state = readState(tree)
    const search = tree && findIn(tree.root, state.query)
    const isOpen = (node: JsonTreeNode) => node.expandable
      && (search?.around.has(node) ? !state.closedInSearch.has(node.path) : state.expanded.has(node.path))
    const visible = tree ? visibleNodes(tree.root, search, isOpen) : []
    const activePath = visible.some(node => node.path === state.activePath) ? state.activePath : visible[0]?.path ?? '$'

    const searchable = options.searchable !== false
    const copyable = options.copyable !== false && hasData
    const hasGroups = Boolean(tree?.root.expandable)
    const action = (name: string, label: string) =>
      h('button', { type: 'button', class: 'json-viewer-action', 'data-action': name, hidden: !hasGroups }, label)
    const view: View = {
      attributes: {},
      children: [
        h(
          'div', { class: 'json-viewer-toolbar', hidden: !searchable && !copyable && !hasGroups },
          h(
            'div', { class: 'json-viewer-search', hidden: !searchable },
            h('input', { type: 'search', class: 'json-viewer-search-input', 'aria-label': labels.search, placeholder: labels.searchPlaceholder }),
            h('button', { type: 'button', class: 'json-viewer-clear', 'aria-label': labels.clearSearch, hidden: !state.query }, '×'),
          ),
          h('span', { class: 'json-viewer-matches' }, search && labels.matches(search.matched.size)),
          h(
            'div', { class: 'json-viewer-actions' },
            action('expand-all', labels.expandAll),
            action('collapse-all', labels.collapseAll),
            copyButtonView('json-viewer-action json-viewer-copy', state.copyState, labels, { hidden: !copyable }),
          ),
        ),
        h(
          'div', { class: 'json-viewer-body' },
          !resolved.ok && h('p', { class: 'json-viewer-error', role: 'alert' }, `${labels.invalidJson}: ${resolved.error}`),
          resolved.ok && visible.length === 0 && h('p', { class: 'json-viewer-empty' }, search ? labels.noMatches : labels.empty),
          visible.length > 0 && h(
            'div', { class: 'json-viewer-tree', role: 'tree', 'aria-label': options.label || labels.tree },
            visible.map(node => rowOf(node, isOpen(node), node.path === activePath, Boolean(search?.matched.has(node)))),
          ),
          tree?.truncated && h('p', { class: 'json-viewer-truncated' }, labels.truncated(tree.count)),
        ),
        statusView('json-viewer-status', state.message),
      ],
    }
    return { view, model: { tree, search, visible, activePath, isOpen } }
  }
}

/** Keeps `lastResult` from comparing the data itself. */
class JsonValueHolder {
  constructor(readonly current: unknown) {}
}

function defaultExpanded(options: JsonViewerOptions, tree: JsonTree | undefined): ReadonlySet<string> {
  return new Set(options.defaultExpandedPaths ?? (tree ? initialExpandedPaths(tree.root, options.defaultExpandDepth ?? 2) : []))
}

/** The first content of a JsonViewer, for a server or the first render. */
export function jsonViewerView(options: JsonViewerOptions): View {
  return createJsonView()(options, tree => ({
    query: '', closedInSearch: new Set(), activePath: '$',
    expanded: options.expandedPaths ? new Set(options.expandedPaths) : defaultExpanded(options, tree),
  })).view
}

const TYPEAHEAD_DELAY = 500

export class JsonViewerController extends ViewController<JsonViewerOptions> {
  private readonly render = createJsonView()
  private model: JsonModel | undefined
  /** Undefined until the reader opens or closes something, so that data which comes later still opens by default. */
  private localExpanded: ReadonlySet<string> | undefined
  private closedInSearch: ReadonlySet<string> = new Set()
  private query = ''
  private announcedQuery = ''
  private activePath = '$'
  private typed = ''
  private typedAt = 0

  override connect(): void {
    // Text that the reader typed before this code was ready.
    if (!this.connected) this.query = this.input()?.value ?? this.query
    super.connect()
  }

  protected view(): View {
    const { view, model } = this.render(this.readOptions(), tree => ({
      query: this.query, closedInSearch: this.closedInSearch, activePath: this.activePath, expanded: this.expanded(tree),
      copyState: this.copyState, message: this.message,
    }))
    this.model = model
    this.activePath = model.activePath
    return view
  }

  protected override updated(): void {
    const input = this.input()!
    if (input.value !== this.query) input.value = this.query
    if (this.announcedQuery === this.query) return
    this.announcedQuery = this.query
    const { search } = this.model!
    if (!search) return
    const labels = jsonViewerLabels(this.readOptions().labels, this.readOptions().i18n)
    this.announce(search.matched.size > 0 ? labels.matches(search.matched.size) : labels.noMatches)
    super.sync()
  }

  override sync(): void {
    if (!this.connected) return
    const hadFocus = this.root.querySelector('.json-viewer-tree')?.contains(this.root.ownerDocument.activeElement) ?? false
    super.sync()
    // The focused entry can be inside one that closed.
    if (hadFocus && !this.root.contains(this.root.ownerDocument.activeElement)) this.focusActive()
  }

  protected listen(signal: AbortSignal): void {
    this.root.addEventListener('click', event => {
      const target = event.target as Element
      const node = this.nodeAt(target)
      if (node) {
        this.activePath = node.path
        if (node.expandable) this.toggle(node)
        else this.sync()
        this.focusActive()
        return
      }
      const button = target.closest<HTMLElement>('button')
      if (!button) return
      if (button.matches('.json-viewer-clear')) {
        this.setQuery('')
        this.input()?.focus()
      } else if (button.matches('.json-viewer-copy')) {
        this.copyJson()
      } else if (button.dataset.action === 'expand-all') {
        this.closedInSearch = new Set()
        this.setExpanded(this.model?.tree?.allExpandablePaths ?? [])
      } else if (button.dataset.action === 'collapse-all') {
        this.closedInSearch = new Set([...this.model?.search?.around ?? []].map(item => item.path))
        this.setExpanded([])
      }
    }, { signal })
    this.root.addEventListener('input', event => {
      if (event.target === this.input()) this.setQuery((event.target as HTMLInputElement).value)
    }, { signal })
    this.root.addEventListener('focusin', event => {
      const node = this.nodeAt(event.target as Element)
      if (!node || node.path === this.activePath) return
      this.activePath = node.path
      this.sync()
    }, { signal })
    this.root.addEventListener('keydown', event => this.onKeyDown(event), { signal })
  }

  private input(): HTMLInputElement | null {
    return this.find<HTMLInputElement>('json-viewer-search-input')
  }

  private expanded(tree = this.model?.tree): ReadonlySet<string> {
    const options = this.readOptions()
    return options.expandedPaths ? new Set(options.expandedPaths) : this.localExpanded ?? defaultExpanded(options, tree)
  }

  private copyJson(): void {
    const { source, value } = this.readOptions()
    const labels = () => jsonViewerLabels(this.readOptions().labels, this.readOptions().i18n)
    const text = source ?? safeJsonStringify(value)
    if (text) return this.copy(text, labels, json => this.readOptions().onCopy?.(json))
    this.announce(labels().copyFailed)
    this.sync()
  }

  private setQuery(query: string): void {
    this.query = query
    this.closedInSearch = new Set()
    this.sync()
  }

  private setExpanded(paths: Iterable<string>): void {
    const next = new Set(paths)
    const options = this.readOptions()
    if (options.expandedPaths === undefined) this.localExpanded = next
    options.onExpandedPathsChange?.([...next])
    this.sync()
  }

  private toggle(node: JsonTreeNode): void {
    // Entries around a match are open because of the search. That does not change what the owner knows.
    const inSearch = Boolean(this.model?.search?.around.has(node))
    const paths = new Set(inSearch ? this.closedInSearch : this.expanded())
    if (!paths.delete(node.path)) paths.add(node.path)
    if (inSearch) {
      this.closedInSearch = paths
      this.sync()
    } else {
      this.setExpanded(paths)
    }
  }

  private nodeAt(target: Element): JsonTreeNode | undefined {
    const path = target.closest<HTMLElement>('.json-viewer-node')?.dataset.jsonPath
    return path === undefined ? undefined : this.model?.visible.find(node => node.path === path)
  }

  private focusActive(): void {
    const index = this.model?.visible.findIndex(node => node.path === this.activePath) ?? -1
    ;(this.find('json-viewer-tree')?.children[index] as HTMLElement | undefined)?.focus()
  }

  private focusNode(node: JsonTreeNode | undefined): void {
    if (!node) return
    this.activePath = node.path
    this.sync()
    this.focusActive()
  }

  private onKeyDown(event: KeyboardEvent): void {
    // With a modifier, keys belong to the browser: Alt and an arrow goes back, Ctrl and a letter is a shortcut.
    if (event.ctrlKey || event.metaKey || event.altKey || !this.model) return
    const node = this.nodeAt(event.target as Element)
    if (!node) return
    const { visible, isOpen, tree } = this.model
    const index = visible.indexOf(node)
    const step = inlineArrowStep(event.key, this.root)

    if (event.key === 'ArrowDown') this.focusNode(visible[index + 1])
    else if (event.key === 'ArrowUp') this.focusNode(visible[index - 1])
    else if (event.key === 'Home') this.focusNode(visible[0])
    else if (event.key === 'End') this.focusNode(visible.at(-1))
    else if (step === 1) {
      if (node.expandable && !isOpen(node)) this.toggle(node)
      else if (node.expandable && visible[index + 1]?.parentPath === node.path) this.focusNode(visible[index + 1])
    } else if (step === -1) {
      if (isOpen(node)) this.toggle(node)
      else this.focusNode(visible.find(item => item.path === node.parentPath))
    } else if (event.key === 'Enter' || (event.key === ' ' && !this.isTyping())) {
      if (node.expandable) this.toggle(node)
    } else if (event.key === '*') {
      const siblings = visible.filter(item => item.parentPath === node.parentPath && item.expandable && !isOpen(item)).map(item => item.path)
      this.closedInSearch = new Set([...this.closedInSearch].filter(path => !siblings.includes(path)))
      if (tree) this.setExpanded([...this.expanded(), ...siblings])
    } else if ([...event.key].length === 1) this.focusTyped(event.key, index)
    else return
    event.preventDefault()
  }

  private isTyping(): boolean {
    return this.typed !== '' && Date.now() - this.typedAt < TYPEAHEAD_DELAY
  }

  /** Moves to the next entry whose name starts with the typed letters. The same letter again goes to the next one. */
  private focusTyped(letter: string, index: number): void {
    this.typed = this.isTyping() ? this.typed + letter : letter
    this.typedAt = Date.now()
    const isRepeated = [...this.typed].every(item => item === this.typed[0])
    const start = foldSearchText(isRepeated ? this.typed[0]! : this.typed)
    const visible = this.model!.visible
    const first = isRepeated ? index + 1 : index
    for (let offset = 0; offset < visible.length; offset++) {
      const node = visible[(first + offset) % visible.length]!
      if (foldSearchText(node.key ?? '').startsWith(start)) return this.focusNode(node)
    }
  }
}
