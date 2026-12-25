import { CopyController } from './copy-button.js'
import { inlineArrowStep } from './direction.js'
import { foldSearchText } from './search-text.js'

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
  copyPath: string
  invalidJson: string
  empty: string
  noMatches: string
  circular: string
  items: (count: number) => string
  keys: (count: number) => string
  matches: (count: number) => string
  expanded: (name: string) => string
  collapsed: (name: string) => string
}

export interface JsonViewerOptions {
  /** Any JavaScript value (object, array, primitive). Ignored when `source` is provided. */
  value?: unknown
  /** Untrusted raw JSON string to parse safely. Shows an error message if malformed. */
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
  /** Name of the root node (defaults to `"root"` when shown). */
  rootName?: string
  /** Sort object keys alphabetically. Defaults to false. */
  sortKeys?: boolean
  /** Maximum nodes rendered before stopping to protect against huge payloads. Defaults to 10,000. */
  maxNodes?: number
  onCopy?: (json: string) => void
  labels?: Partial<JsonViewerLabels>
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
  matched: boolean
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const defaultLabels: JsonViewerLabels = {
  tree: 'JSON data',
  search: 'Search JSON',
  searchPlaceholder: 'Search keys or values…',
  clearSearch: 'Clear search',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  copy: 'Copy JSON',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  copyPath: 'Copy path',
  invalidJson: 'Invalid JSON',
  empty: 'Empty value',
  noMatches: 'No matching entries.',
  circular: '[Circular]',
  items: count => plural(count, 'item', 'items'),
  keys: count => plural(count, 'key', 'keys'),
  matches: count => plural(count, 'match', 'matches'),
  expanded: name => `Expanded ${name}`,
  collapsed: name => `Collapsed ${name}`,
}

export function jsonViewerLabels(labels?: Partial<JsonViewerLabels>): JsonViewerLabels {
  return { ...defaultLabels, ...labels }
}

function escapePathKey(key: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`
}

function formatPrimitive(value: unknown): { kind: JsonValueKind; preview: string } {
  if (value === null) return { kind: 'null', preview: 'null' }
  if (value === undefined) return { kind: 'undefined', preview: 'undefined' }
  const t = typeof value
  if (t === 'string') return { kind: 'string', preview: JSON.stringify(value) }
  if (t === 'number') return { kind: 'number', preview: Object.is(value, -0) ? '-0' : String(value) }
  if (t === 'bigint') return { kind: 'number', preview: `${value}n` }
  if (t === 'boolean') return { kind: 'boolean', preview: String(value) }
  if (value instanceof Date) return { kind: 'string', preview: JSON.stringify(value.toISOString()) }
  if (t === 'function') return { kind: 'string', preview: `"[Function ${(value as { name?: string }).name || 'anonymous'}]"` }
  return { kind: 'string', preview: JSON.stringify(String(value)) }
}

/** Parses an optional raw JSON string or returns the provided value safely. */
export function resolveJsonInput(options: Pick<JsonViewerOptions, 'value' | 'source'>): { ok: true; value: unknown } | { ok: false; error: string } {
  if (options.source !== undefined) {
    try {
      return { ok: true, value: JSON.parse(options.source) as unknown }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' }
    }
  }
  return { ok: true, value: options.value }
}

/** Builds a cycle-safe, bounded JSON tree model. */
export function buildJsonTree(
  value: unknown,
  options: { rootName?: string; sortKeys?: boolean; maxNodes?: number; labels?: Partial<JsonViewerLabels> } = {},
): { root: JsonTreeNode; allExpandablePaths: string[]; truncated: boolean } {
  const labels = jsonViewerLabels(options.labels)
  const maxNodes = options.maxNodes ?? 10_000
  const allExpandablePaths: string[] = []
  let count = 0
  let truncated = false

  function visit(
    current: unknown,
    path: string,
    parentPath: string | undefined,
    key: string | undefined,
    depth: number,
    ancestors: Set<object>,
    setSize: number,
    posInSet: number,
  ): JsonTreeNode {
    count++
    if (current !== null && typeof current === 'object' && !(current instanceof Date)) {
      if (ancestors.has(current)) {
        return {
          path, parentPath, key, depth, kind: 'circular',
          preview: labels.circular, summary: labels.circular,
          expandable: false, childCount: 0, children: [], setSize, posInSet, matched: false,
        }
      }
      const isArray = Array.isArray(current)
      const entries: [string, unknown][] = isArray
        ? current.map((item, idx) => [String(idx), item])
        : (() => {
            const keys = Object.keys(current)
            if (options.sortKeys) keys.sort((a, b) => a.localeCompare(b))
            return keys.map(k => [k, (current as Record<string, unknown>)[k]])
          })()
      const childCount = entries.length
      const expandable = childCount > 0
      if (expandable) allExpandablePaths.push(path)

      const children: JsonTreeNode[] = []
      if (expandable) {
        const nextAncestors = new Set(ancestors)
        nextAncestors.add(current)
        for (let idx = 0; idx < entries.length; idx++) {
          if (count >= maxNodes) {
            truncated = true
            break
          }
          const [childKey, childVal] = entries[idx]!
          const childPath = isArray ? `${path}[${childKey}]` : `${path}${escapePathKey(childKey)}`
          children.push(visit(childVal, childPath, path, childKey, depth + 1, nextAncestors, entries.length, idx + 1))
        }
      }

      const summary = isArray
        ? (childCount === 0 ? '[]' : `[ ${labels.items(childCount)} ]`)
        : (childCount === 0 ? '{}' : `{ ${labels.keys(childCount)} }`)

      return {
        path, parentPath, key, depth,
        kind: isArray ? 'array' : 'object',
        preview: isArray ? '[' : '{',
        summary,
        expandable,
        childCount,
        children,
        setSize,
        posInSet,
        matched: false,
      }
    }

    const prim = formatPrimitive(current)
    return {
      path, parentPath, key, depth,
      kind: prim.kind,
      preview: prim.preview,
      summary: prim.preview,
      expandable: false,
      childCount: 0,
      children: [],
      setSize,
      posInSet,
      matched: false,
    }
  }

  const root = visit(value, '$', undefined, options.rootName, 0, new Set(), 1, 1)
  return { root, allExpandablePaths, truncated }
}

/** Collects paths expanded up to `depth`. */
export function initialExpandedPaths(root: JsonTreeNode, depth: number): string[] {
  const paths: string[] = []
  const walk = (node: JsonTreeNode) => {
    if (node.expandable && node.depth < depth) {
      paths.push(node.path)
      for (const child of node.children) walk(child)
    }
  }
  walk(root)
  return paths
}

/** Safe JSON serialization for copy button (handles cycles and BigInt). */
export function safeJsonStringify(value: unknown): string {
  const seen = new WeakSet<object>()
  try {
    return JSON.stringify(value, (_key, val: unknown) => {
      if (typeof val === 'bigint') return `${val}n`
      if (val !== null && typeof val === 'object') {
        if (seen.has(val)) return '[Circular]'
        seen.add(val)
      }
      return val
    }, 2) ?? String(value)
  } catch {
    return String(value)
  }
}

export class JsonViewerController {
  private expanded: Set<string> | undefined
  private query = ''
  private activePath = '$'
  private connected = false
  private copyController: CopyController | undefined
  private copyState: 'idle' | 'pending' | 'copied' | 'error' = 'idle'
  private lastSource: string | undefined
  private lastValue: unknown = Symbol('init')
  private lastSortKeys: boolean | undefined
  private lastRootName: string | undefined

  private toolbarEl: HTMLElement | undefined
  private searchInput: HTMLInputElement | undefined
  private clearBtn: HTMLButtonElement | undefined
  private expandAllBtn: HTMLButtonElement | undefined
  private collapseAllBtn: HTMLButtonElement | undefined
  private copyBtn: HTMLButtonElement | undefined
  private matchCountEl: HTMLElement | undefined
  private bodyEl: HTMLElement | undefined
  private treeEl: HTMLElement | undefined
  private statusEl: HTMLElement | undefined

  private cachedResult: { ok: true; root: JsonTreeNode; allExpandablePaths: string[]; rawValue: unknown } | { ok: false; error: string } = { ok: false, error: '' }
  private visibleNodes: JsonTreeNode[] = []

  constructor(
    private readonly rootEl: HTMLElement,
    private readonly readOptions: () => JsonViewerOptions,
  ) {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.buildShell()
    this.sync()
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    this.copyController?.dispose()
    this.copyController = undefined
  }

  private buildShell(): void {
    this.rootEl.replaceChildren()
    const toolbar = document.createElement('div')
    toolbar.className = 'json-viewer-toolbar'

    const searchWrap = document.createElement('div')
    searchWrap.className = 'json-viewer-search'
    const searchInput = document.createElement('input')
    searchInput.type = 'search'
    searchInput.className = 'json-viewer-search-input'
    searchInput.addEventListener('input', () => {
      this.query = searchInput.value
      this.renderTree()
    })
    const clearBtn = document.createElement('button')
    clearBtn.type = 'button'
    clearBtn.className = 'json-viewer-clear'
    clearBtn.textContent = '×'
    clearBtn.hidden = true
    clearBtn.addEventListener('click', () => {
      this.query = ''
      searchInput.value = ''
      this.renderTree()
      searchInput.focus()
    })
    searchWrap.append(searchInput, clearBtn)

    const matchCount = document.createElement('span')
    matchCount.className = 'json-viewer-matches'

    const actions = document.createElement('div')
    actions.className = 'json-viewer-actions'

    const expandAllBtn = document.createElement('button')
    expandAllBtn.type = 'button'
    expandAllBtn.className = 'json-viewer-action'
    expandAllBtn.dataset.action = 'expand-all'
    expandAllBtn.addEventListener('click', () => this.expandAll())

    const collapseAllBtn = document.createElement('button')
    collapseAllBtn.type = 'button'
    collapseAllBtn.className = 'json-viewer-action'
    collapseAllBtn.dataset.action = 'collapse-all'
    collapseAllBtn.addEventListener('click', () => this.collapseAll())

    const copyBtn = document.createElement('button')
    copyBtn.type = 'button'
    copyBtn.className = 'json-viewer-action json-viewer-copy'
    copyBtn.addEventListener('click', () => this.copyController?.copy())

    actions.append(expandAllBtn, collapseAllBtn, copyBtn)
    toolbar.append(searchWrap, matchCount, actions)

    const body = document.createElement('div')
    body.className = 'json-viewer-body'

    const tree = document.createElement('div')
    tree.className = 'json-viewer-tree'
    tree.setAttribute('role', 'tree')
    tree.addEventListener('keydown', event => this.onTreeKeyDown(event))

    const status = document.createElement('div')
    status.className = 'json-viewer-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    body.append(tree)
    this.rootEl.append(toolbar, body, status)

    this.toolbarEl = toolbar
    this.searchInput = searchInput
    this.clearBtn = clearBtn
    this.expandAllBtn = expandAllBtn
    this.collapseAllBtn = collapseAllBtn
    this.copyBtn = copyBtn
    this.matchCountEl = matchCount
    this.bodyEl = body
    this.treeEl = tree
    this.statusEl = status

    this.copyController = new CopyController({
      text: () => (this.cachedResult.ok ? safeJsonStringify(this.cachedResult.rawValue) : ''),
      disabled: () => !this.cachedResult.ok,
      onStateChange: state => {
        this.copyState = state
        this.updateCopyButton()
      },
      onCopy: text => {
        const labels = jsonViewerLabels(this.readOptions().labels)
        this.announce(labels.copied)
        this.readOptions().onCopy?.(text)
      },
      onCopyError: () => {
        const labels = jsonViewerLabels(this.readOptions().labels)
        this.announce(labels.copyFailed)
      },
    })
  }

  private getExpandedSet(): Set<string> {
    const opts = this.readOptions()
    if (opts.expandedPaths !== undefined) return new Set(opts.expandedPaths)
    if (!this.expanded) {
      if (opts.defaultExpandedPaths !== undefined) {
        this.expanded = new Set(opts.defaultExpandedPaths)
      } else if (this.cachedResult.ok) {
        this.expanded = new Set(initialExpandedPaths(this.cachedResult.root, opts.defaultExpandDepth ?? 2))
      } else {
        this.expanded = new Set()
      }
    }
    return this.expanded
  }

  private setExpanded(next: Set<string>, announcement?: string): void {
    const opts = this.readOptions()
    const list = [...next]
    if (opts.expandedPaths === undefined) {
      this.expanded = next
    }
    opts.onExpandedPathsChange?.(list)
    if (announcement) this.announce(announcement)
    this.renderTree()
  }

  private togglePath(node: JsonTreeNode): void {
    if (!node.expandable) return
    const current = new Set(this.getExpandedSet())
    const labels = jsonViewerLabels(this.readOptions().labels)
    const name = node.key ?? node.path
    if (current.has(node.path)) {
      current.delete(node.path)
      this.setExpanded(current, labels.collapsed(name))
    } else {
      current.add(node.path)
      this.setExpanded(current, labels.expanded(name))
    }
  }

  private expandAll(): void {
    if (!this.cachedResult.ok) return
    this.setExpanded(new Set(this.cachedResult.allExpandablePaths))
  }

  private collapseAll(): void {
    this.setExpanded(new Set())
  }

  private announce(message: string): void {
    if (!this.statusEl) return
    this.statusEl.textContent = ''
    this.statusEl.textContent = message
  }

  private updateCopyButton(): void {
    if (!this.copyBtn) return
    const labels = jsonViewerLabels(this.readOptions().labels)
    this.copyBtn.textContent = this.copyState === 'copied' ? labels.copied : this.copyState === 'error' ? labels.copyFailed : labels.copy
    if (this.copyState === 'copied') this.copyBtn.dataset.copied = 'true'
    else delete this.copyBtn.dataset.copied
  }

  sync(): void {
    if (!this.connected || !this.treeEl) return
    const opts = this.readOptions()
    const labels = jsonViewerLabels(opts.labels)

    const regionName = opts.label || labels.tree
    this.treeEl.setAttribute('aria-label', regionName)

    const dataChanged =
      opts.source !== this.lastSource ||
      opts.value !== this.lastValue ||
      opts.sortKeys !== this.lastSortKeys ||
      opts.rootName !== this.lastRootName

    if (dataChanged) {
      this.lastSource = opts.source
      this.lastValue = opts.value
      this.lastSortKeys = opts.sortKeys
      this.lastRootName = opts.rootName
      const resolved = resolveJsonInput(opts)
      if (!resolved.ok) {
        this.cachedResult = { ok: false, error: resolved.error }
      } else {
        const built = buildJsonTree(resolved.value, {
          rootName: opts.rootName,
          sortKeys: opts.sortKeys,
          maxNodes: opts.maxNodes,
          labels: opts.labels,
        })
        this.cachedResult = { ok: true, root: built.root, allExpandablePaths: built.allExpandablePaths, rawValue: resolved.value }
        if (this.expanded === undefined && opts.expandedPaths === undefined) {
          this.expanded = new Set(
            opts.defaultExpandedPaths ?? initialExpandedPaths(built.root, opts.defaultExpandDepth ?? 2),
          )
        }
      }
      this.copyController?.sync()
    }

    const searchable = opts.searchable !== false
    const copyable = opts.copyable !== false
    if (this.searchInput) {
      this.searchInput.parentElement!.hidden = !searchable
      this.searchInput.setAttribute('aria-label', labels.search)
      this.searchInput.placeholder = labels.searchPlaceholder
    }
    if (this.clearBtn) this.clearBtn.setAttribute('aria-label', labels.clearSearch)
    if (this.expandAllBtn) {
      this.expandAllBtn.textContent = labels.expandAll
      this.expandAllBtn.hidden = !this.cachedResult.ok || this.cachedResult.allExpandablePaths.length === 0
    }
    if (this.collapseAllBtn) {
      this.collapseAllBtn.textContent = labels.collapseAll
      this.collapseAllBtn.hidden = !this.cachedResult.ok || this.cachedResult.allExpandablePaths.length === 0
    }
    if (this.copyBtn) {
      this.copyBtn.hidden = !copyable || !this.cachedResult.ok
      this.updateCopyButton()
    }
    if (this.toolbarEl) {
      const anyVisible = searchable || (this.cachedResult.ok && (copyable || this.cachedResult.allExpandablePaths.length > 0))
      this.toolbarEl.hidden = !anyVisible
    }

    this.renderTree()
  }

  private renderTree(): void {
    if (!this.treeEl || !this.bodyEl) return
    const opts = this.readOptions()
    const labels = jsonViewerLabels(opts.labels)
    const focusedPath = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-json-path]')?.dataset.jsonPath
    const hadFocusInTree = Boolean(focusedPath && this.treeEl.contains(document.activeElement))

    if (this.clearBtn) this.clearBtn.hidden = this.query.length === 0

    if (!this.cachedResult.ok) {
      this.visibleNodes = []
      this.treeEl.replaceChildren()
      const err = document.createElement('p')
      err.className = 'json-viewer-error'
      err.setAttribute('role', 'alert')
      err.textContent = `${labels.invalidJson}: ${this.cachedResult.error}`
      this.treeEl.append(err)
      if (this.matchCountEl) this.matchCountEl.textContent = ''
      return
    }

    const expandedSet = this.getExpandedSet()
    const needle = foldSearchText(this.query.trim())
    const matchedPaths = new Set<string>()
    const autoExpanded = new Set<string>()

    if (needle) {
      const scan = (node: JsonTreeNode): boolean => {
        const keyHit = node.key !== undefined && foldSearchText(node.key).includes(needle)
        const valHit = !node.expandable && foldSearchText(node.preview).includes(needle)
        let childHit = false
        for (const child of node.children) {
          if (scan(child)) childHit = true
        }
        if (keyHit || valHit) matchedPaths.add(node.path)
        if (childHit) autoExpanded.add(node.path)
        return keyHit || valHit || childHit
      }
      scan(this.cachedResult.root)
    }

    if (this.matchCountEl) {
      this.matchCountEl.textContent = needle ? labels.matches(matchedPaths.size) : ''
    }

    const visible: JsonTreeNode[] = []
    const collectVisible = (node: JsonTreeNode) => {
      if (needle && !matchedPaths.has(node.path) && !autoExpanded.has(node.path)) return
      visible.push(node)
      const isOpen = node.expandable && (expandedSet.has(node.path) || autoExpanded.has(node.path))
      if (isOpen) {
        for (const child of node.children) collectVisible(child)
      }
    }
    collectVisible(this.cachedResult.root)
    this.visibleNodes = visible

    if (visible.length === 0) {
      this.treeEl.replaceChildren()
      const empty = document.createElement('p')
      empty.className = 'json-viewer-empty'
      empty.textContent = needle ? labels.noMatches : labels.empty
      this.treeEl.append(empty)
      return
    }

    if (!visible.some(n => n.path === this.activePath)) {
      this.activePath = visible[0]!.path
    }

    const frag = document.createDocumentFragment()
    for (const node of visible) {
      const isOpen = node.expandable && (expandedSet.has(node.path) || autoExpanded.has(node.path))
      const row = document.createElement('div')
      row.className = 'json-viewer-node'
      row.setAttribute('role', 'treeitem')
      row.setAttribute('aria-level', String(node.depth + 1))
      row.setAttribute('aria-setsize', String(node.setSize))
      row.setAttribute('aria-posinset', String(node.posInSet))
      if (node.expandable) row.setAttribute('aria-expanded', String(isOpen))
      row.dataset.jsonPath = node.path
      row.dataset.kind = node.kind
      if (matchedPaths.has(node.path)) row.dataset.matched = 'true'
      row.tabIndex = node.path === this.activePath ? 0 : -1
      row.style.setProperty('--json-depth', String(node.depth))

      row.addEventListener('focus', () => {
        this.activePath = node.path
      })

      if (node.expandable) {
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.className = 'json-viewer-toggle'
        toggle.tabIndex = -1
        toggle.setAttribute('aria-hidden', 'true')
        toggle.textContent = isOpen ? '▾' : '▸'
        toggle.addEventListener('click', event => {
          event.stopPropagation()
          this.activePath = node.path
          this.togglePath(node)
          this.focusNode(node.path)
        })
        row.append(toggle)
        row.addEventListener('click', () => {
          this.activePath = node.path
          this.togglePath(node)
          this.focusNode(node.path)
        })
      } else {
        const spacer = document.createElement('span')
        spacer.className = 'json-viewer-leaf-spacer'
        spacer.setAttribute('aria-hidden', 'true')
        row.append(spacer)
        row.addEventListener('click', () => {
          this.activePath = node.path
          this.focusNode(node.path)
        })
      }

      if (node.key !== undefined) {
        const keyEl = document.createElement('span')
        keyEl.className = 'json-viewer-key'
        keyEl.textContent = node.key
        const colon = document.createElement('span')
        colon.className = 'json-viewer-punct'
        colon.textContent = ': '
        row.append(keyEl, colon)
      }

      const valueEl = document.createElement('span')
      valueEl.className = `json-viewer-value json-viewer-value-${node.kind}`
      valueEl.textContent = node.expandable ? node.summary : node.preview
      row.append(valueEl)

      frag.append(row)
    }

    this.treeEl.replaceChildren(frag)
    if (hadFocusInTree && focusedPath) {
      this.focusNode(visible.some(n => n.path === focusedPath) ? focusedPath : this.activePath)
    }
  }

  private focusNode(path: string): void {
    if (!this.treeEl) return
    this.activePath = path
    for (const el of this.treeEl.querySelectorAll<HTMLElement>('[data-json-path]')) {
      const active = el.dataset.jsonPath === path
      el.tabIndex = active ? 0 : -1
      if (active) el.focus()
    }
  }

  private onTreeKeyDown(event: KeyboardEvent): void {
    if (this.visibleNodes.length === 0) return
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-json-path]')
    const path = target?.dataset.jsonPath ?? this.activePath
    const index = this.visibleNodes.findIndex(n => n.path === path)
    if (index === -1) return
    const current = this.visibleNodes[index]!
    const expandedSet = this.getExpandedSet()

    const horizontalStep = inlineArrowStep(event.key, this.treeEl ?? this.rootEl)

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = this.visibleNodes[Math.min(index + 1, this.visibleNodes.length - 1)]!
      this.focusNode(next.path)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prev = this.visibleNodes[Math.max(index - 1, 0)]!
      this.focusNode(prev.path)
    } else if (event.key === 'Home') {
      event.preventDefault()
      this.focusNode(this.visibleNodes[0]!.path)
    } else if (event.key === 'End') {
      event.preventDefault()
      this.focusNode(this.visibleNodes[this.visibleNodes.length - 1]!.path)
    } else if (horizontalStep === 1) {
      event.preventDefault()
      if (current.expandable) {
        if (!expandedSet.has(current.path)) {
          this.togglePath(current)
          this.focusNode(current.path)
        } else if (current.children[0]) {
          this.focusNode(current.children[0].path)
        }
      }
    } else if (horizontalStep === -1) {
      event.preventDefault()
      if (current.expandable && expandedSet.has(current.path)) {
        this.togglePath(current)
        this.focusNode(current.path)
      } else if (current.parentPath) {
        this.focusNode(current.parentPath)
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (current.expandable) {
        event.preventDefault()
        this.togglePath(current)
        this.focusNode(current.path)
      }
    } else if (event.key === '*') {
      event.preventDefault()
      const next = new Set(expandedSet)
      for (const sibling of this.visibleNodes) {
        if (sibling.parentPath === current.parentPath && sibling.expandable) {
          next.add(sibling.path)
        }
      }
      this.setExpanded(next)
      this.focusNode(current.path)
    }
  }
}
