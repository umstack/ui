import { CollectionState, CollectionTypeahead } from './collection.js'
import { inlineArrowStep } from './direction.js'
import { sameFields } from './item-fields.js'
import type { SelectionMode } from './types.js'

export interface TreeItem {
  /** Stable identity, unique in the whole tree. Later duplicates are ignored. */
  value: string
  label: string
  /** Text used by type-ahead when it differs from the label. */
  textValue?: string
  description?: string
  disabled?: boolean
  children?: readonly TreeItem[]
  /** With `children` left out, says that they exist and expanding should ask `loadChildren` for them. */
  hasChildren?: boolean
}

export interface TreeOptions {
  items?: readonly TreeItem[]
  expandedKeys?: Iterable<string>
  defaultExpandedKeys?: Iterable<string>
  selectionMode?: SelectionMode | 'none'
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  disabledKeys?: Iterable<string>
  disabled?: boolean
  disallowEmptySelection?: boolean
  /** Called once per expanded branch. A rejection shows the error row, which retries. */
  loadChildren?: (item: TreeItem, context: { signal: AbortSignal }) => Promise<readonly TreeItem[]>
  loadingContent?: string
  loadedContent?: string
  errorContent?: string
  emptyContent?: string
  onExpandedChange?: (keys: string[]) => void
  onSelectionChange?: (keys: string[]) => void
  onAction?: (key: string) => void
}

export type TreeRowKind = 'item' | 'loading' | 'error'

/** One visible line of the tree, with every value an adapter needs to render it. */
export interface TreeRow {
  /** Render key and DOM identity. Loading and error rows belong to `item`, their parent. */
  key: string
  kind: TreeRowKind
  item: TreeItem
  text: string
  level: number
  expandable: boolean
  expanded: boolean
  selected: boolean
  disabled: boolean
  tabIndex: 0 | -1
  /** ARIA and `data-*` attributes, identical in every adapter. */
  attributes: Record<string, string | undefined>
  /** The same for the arrow control inside the row. */
  toggleAttributes: Record<string, string | undefined>
}

export interface TreeNode {
  item: TreeItem
  parent: string | undefined
  level: number
  position: number
  setSize: number
  /** Every known child. `children` holds the ones that a filter leaves. */
  branch: string[]
  children: string[]
  /** Children are announced by the item but not known yet. */
  pending: boolean
}

type TreeBranch =
  | { status: 'loading'; abort: AbortController }
  /** Without `loadChildren`, the owner supplies the children. */
  | { status: 'waiting' }
  | { status: 'error' }
  | { status: 'loaded'; children: readonly TreeItem[] }

const hiddenToggle = { role: undefined, 'aria-label': undefined, 'aria-expanded': undefined, 'aria-hidden': 'true', 'data-tree-toggle': undefined }

const itemKey = (value: string) => `item:${value}`

/** The item as it is now. An owner may add or remove children in place too. */
const readFields = (item: TreeItem) => ({ ...item, label: item.label, description: item.description, children: item.children?.length })

/** Expansion, keyed selection, on-demand branches, and the roving tab stop, without any DOM. */
export class TreeState {
  options: TreeOptions = {}
  announcement = ''
  protected readonly collection = new CollectionState()
  private expanded: Set<string>
  private selected: string[]
  protected nodes = new Map<string, TreeNode>()
  protected roots: string[] = []
  private matches: ((item: TreeItem) => boolean) | undefined
  private unfilteredExpanded: Set<string> | undefined
  /** Items that the filter found, in tree order. */
  matchedKeys: string[] = []
  private branches = new Map<string, TreeBranch>()
  private active: { key: string; ancestors: string[]; index: number } | undefined
  private cachedRows: TreeRow[] | undefined
  /** What `cachedRows` were made from. */
  private rowFields: ReturnType<typeof readFields>[] = []
  private unread: string[] = []
  private hadRows = false

  constructor(options: TreeOptions = {}) {
    this.expanded = new Set(options.defaultExpandedKeys)
    this.selected = [...options.defaultSelectedKeys ?? []]
    this.sync(options)
  }

  /** Accept the owner's current options. Starts no work, so it is safe while rendering. */
  sync(options: TreeOptions) {
    // One-shot iterables must survive several reads.
    this.options = {
      ...options,
      expandedKeys: options.expandedKeys && [...options.expandedKeys],
      selectedKeys: options.selectedKeys && [...options.selectedKeys],
      disabledKeys: options.disabledKeys && [...options.disabledKeys],
    }
    this.index()
  }

  /** A copy with other options, for a renderer that may discard what it renders. Only the original may load or change. */
  fork(options: TreeOptions): TreeState {
    const copy = new TreeState()
    copy.expanded = this.expanded
    copy.selected = this.selected
    copy.branches = this.branches
    copy.active = this.active
    copy.announcement = this.announcement
    copy.sync(options)
    return copy
  }

  get mode() { return this.options.selectionMode ?? 'none' }
  get expandedKeys(): string[] { return [...this.options.expandedKeys ?? this.expanded] }
  /** Includes selected keys whose items are collapsed or not loaded yet. */
  get selectedKeys(): string[] { return this.collection.selectedKeys }
  get emptyText() { return this.options.emptyContent ?? 'No items' }
  setExpandedKeys(keys: Iterable<string>) { this.expanded = new Set(keys); this.index() }
  setSelectedKeys(keys: Iterable<string>) { this.selected = [...keys]; this.index() }

  protected get filtered() { return this.matches !== undefined }

  /**
   * Show only the items that match, their parents, and everything inside a match. Loaded branches and selection stay.
   * Parents of a match open, and removing the filter restores the branches that were open before it.
   * Meant for a tree that owns its expansion.
   */
  setFilter(matches: ((item: TreeItem) => boolean) | undefined) {
    if (matches) this.unfilteredExpanded ??= this.expanded
    else if (this.unfilteredExpanded) {
      this.expanded = this.unfilteredExpanded
      this.unfilteredExpanded = undefined
    }
    this.matches = matches
    this.active = undefined
    if (!matches) {
      this.index(true)
      return
    }
    this.index(false)
    const expanded = new Set<string>()
    for (const key of this.matchedKeys) {
      let parent = this.nodes.get(key)?.parent
      while (parent !== undefined && !expanded.has(parent)) {
        expanded.add(parent)
        parent = this.nodes.get(parent)?.parent
      }
    }
    this.expanded = expanded
    this.refresh()
    const first = this.matchedKeys[0]
    if (first !== undefined) this.setActiveMatched(first)
  }

  private setActiveMatched(value: string) {
    const expandedKeys = this.expandedSet()
    let focusableIndex = 0
    for (const visible of this.visibleValues(this.roots, expandedKeys)) {
      if (visible === value) {
        this.active = {
          key: itemKey(value),
          ancestors: this.ancestors(value).map(itemKey),
          index: focusableIndex,
        }
        return
      }
      focusableIndex++
      const node = this.nodes.get(visible)!
      if (node.pending && expandedKeys.has(visible) && this.branches.get(visible)?.status === 'error') {
        focusableIndex++
      }
    }
  }

  protected ancestors(value: string): string[] {
    const keys: string[] = []
    let parent = this.nodes.get(value)?.parent
    while (parent !== undefined) { keys.push(parent); parent = this.nodes.get(parent)?.parent }
    return keys
  }

  private expandedSet(): ReadonlySet<string> {
    return this.options.expandedKeys ? new Set(this.options.expandedKeys) : this.expanded
  }

  private index(shouldRefresh = true) {
    this.nodes = new Map()
    this.roots = this.indexLevel(this.options.items ?? [], undefined, 1)
    this.matchedKeys = []
    if (this.matches) this.roots = this.filterLevel(this.roots, this.matches, false)
    if (shouldRefresh) this.refresh()
  }

  private filterLevel(values: readonly string[], matches: (item: TreeItem) => boolean, insideMatch: boolean): string[] {
    const shown: string[] = []
    for (const value of values) {
      const node = this.nodes.get(value)!
      const matched = matches(node.item)
      if (matched) this.matchedKeys.push(value)
      node.children = this.filterLevel(node.branch, matches, insideMatch || matched)
      if (insideMatch || matched || node.children.length > 0) shown.push(value)
    }
    for (let index = 0; index < shown.length; index++) {
      const node = this.nodes.get(shown[index]!)!
      node.position = index + 1
      node.setSize = shown.length
    }
    return shown
  }

  private indexLevel(items: readonly TreeItem[], parent: string | undefined, level: number): string[] {
    const siblings: TreeNode[] = []
    for (const item of items) {
      if (this.nodes.has(item.value)) continue
      const node: TreeNode = { item, parent, level, position: siblings.length + 1, setSize: 0, branch: [], children: [], pending: false }
      this.nodes.set(item.value, node)
      siblings.push(node)
      const branch = this.branches.get(item.value)
      const loaded = branch?.status === 'loaded' ? branch.children : undefined
      node.children = node.branch = this.indexLevel(item.children ?? loaded ?? [], item.value, level + 1)
      node.pending = Boolean(item.hasChildren) && !item.children && !loaded
    }
    for (const node of siblings) node.setSize = siblings.length
    return siblings.map(node => node.item.value)
  }

  /** The keys to show as selected. */
  protected chosenKeys(): string[] { return [...this.options.selectedKeys ?? this.selected] }
  protected isItemDisabled(node: TreeNode): boolean { return Boolean(node.item.disabled) }

  /** Recompute what depends on expansion: the visible rows, and which items a range may touch. */
  protected refresh() {
    this.cachedRows = undefined
    const visible = new Set(this.visibleValues(this.roots, this.expandedSet()))
    const items: { key: string; textValue: string; disabled: boolean; hidden: boolean }[] = []
    for (const [key, node] of this.nodes) {
      items.push({
        key, textValue: node.item.textValue ?? node.item.label, disabled: this.isItemDisabled(node), hidden: !visible.has(key),
      })
    }
    const selectedKeys = this.chosenKeys()
    // A branch that is not loaded yet must not lose its selected keys on the next gesture.
    for (const key of selectedKeys) if (!this.nodes.has(key)) items.push({ key, textValue: '', disabled: false, hidden: true })
    const { disabledKeys, disabled, disallowEmptySelection } = this.options
    this.collection.update({ selectionMode: this.mode, selectedKeys, disabledKeys, disabled, disallowEmptySelection }, items)
  }

  private isExpandable(node: TreeNode) { return node.children.length > 0 || node.pending }

  protected *visibleValues(values = this.roots, expanded: ReadonlySet<string> = this.expandedSet()): Generator<string> {
    for (const value of values) {
      yield value
      if (expanded.has(value)) yield* this.visibleValues(this.nodes.get(value)!.children, expanded)
    }
  }

  get rows(): TreeRow[] { return this.cachedRows ??= this.createRows() }

  private createRows(): TreeRow[] {
    const expandedKeys = this.expandedSet()
    const selectedKeys = new Set(this.selectedKeys)
    const rows: TreeRow[] = []
    for (const value of this.visibleValues(this.roots, expandedKeys)) {
      const node = this.nodes.get(value)!
      const { item, level } = node
      const expandable = this.isExpandable(node)
      const expanded = expandable && expandedKeys.has(value)
      const selected = selectedKeys.has(value)
      const disabled = this.collection.isDisabled(value)
      const failed = node.pending && this.branches.get(value)?.status === 'error'
      const loading = expanded && node.pending && !failed
      // Where a press on the row selects it, touch screen readers need the arrow to open the branch.
      const namedToggle = expandable && !disabled && this.mode !== 'none'
      rows.push({
        key: itemKey(value), kind: 'item', item, text: item.label, level, expandable, expanded, selected, disabled, tabIndex: -1,
        attributes: {
          role: 'treeitem',
          // Without a name of its own, the row would repeat the name of its arrow control.
          'aria-label': namedToggle ? [item.label, item.description].filter(Boolean).join(', ') : undefined,
          'aria-level': String(level),
          'aria-posinset': String(node.position),
          'aria-setsize': String(node.setSize),
          'aria-expanded': expandable ? String(expanded) : undefined,
          // An item that cannot be selected exposes no selection state.
          'aria-selected': this.mode === 'none' || disabled && !selected ? undefined : String(selected),
          'aria-disabled': disabled ? 'true' : undefined,
          'aria-busy': loading ? 'true' : undefined,
          'data-kind': 'item',
          'data-tree-key': itemKey(value),
          'data-selected': selected ? 'true' : undefined,
          'data-disabled': disabled ? 'true' : undefined,
        },
        toggleAttributes: {
          ...hiddenToggle,
          ...namedToggle && { role: 'button', 'aria-label': item.label, 'aria-expanded': String(expanded), 'aria-hidden': undefined },
          'data-tree-toggle': expandable ? '' : undefined,
        },
      })
      if (!expanded || !node.pending) continue
      const kind = failed ? 'error' : 'loading'
      const key = `${kind}:${value}`
      rows.push({
        key, kind, item, level: level + 1, expandable: false, expanded: false, selected: false, disabled: false, tabIndex: -1,
        text: failed ? this.options.errorContent ?? 'Could not load items. Try again' : this.options.loadingContent ?? 'Loading…',
        // The status region announces loading. Only the retry row is a real, focusable tree item.
        attributes: failed
          ? { role: 'treeitem', 'aria-level': String(level + 1), 'aria-posinset': '1', 'aria-setsize': '1', 'data-kind': kind, 'data-tree-key': key }
          : { 'aria-hidden': 'true', 'data-kind': kind, 'data-tree-key': key },
        toggleAttributes: hiddenToggle,
      })
    }
    const stop = this.tabStop(rows)
    if (stop) stop.tabIndex = 0
    this.rowFields = rows.map(({ item }) => readFields(item))
    return rows
  }

  /** The active row, or the closest one left after it was collapsed away or removed. */
  private tabStop(rows: readonly TreeRow[]): TreeRow | undefined {
    if (this.options.disabled) return
    if (!this.active) {
      let first: TreeRow | undefined
      for (const row of rows) {
        if (row.kind === 'loading') continue
        if (row.selected && !row.disabled) return row
        first ??= row
      }
      return first
    }
    const activeKey = this.active.key
    const focusable: TreeRow[] = []
    for (const row of rows) {
      if (row.kind === 'loading') continue
      if (row.key === activeKey) return row
      focusable.push(row)
    }
    const byKey = new Map<string, TreeRow>()
    for (const row of focusable) byKey.set(row.key, row)
    for (const key of this.active.ancestors) {
      const row = byKey.get(key)
      if (row) return row
    }
    return focusable[Math.min(this.active.index, focusable.length - 1)]
  }

  row(key: string | undefined) { return this.rows.find(row => row.key === key) }
  get activeRow() { return this.rows.find(row => row.tabIndex === 0) }

  /** Returns whether the tab stop moved. */
  setActive(key: string): boolean {
    const rows = this.rows
    const index = rows.findIndex(row => row.key === key)
    if (index < 0) return false
    const row = rows[index]!
    const moved = row.tabIndex !== 0
    const ancestors = this.ancestors(row.item.value)
    if (row.kind !== 'item') ancestors.unshift(row.item.value)
    let focusableIndex = 0
    for (let i = 0; i < index; i++) if (rows[i]!.kind !== 'loading') focusableIndex++
    this.active = { key, ancestors: ancestors.map(itemKey), index: focusableIndex }
    if (!moved) return false
    // Only the tab stop differs, so the other rows stay the same objects. New ones leave earlier renders alone.
    // An item that was edited in place needs new rows, because some renderers only look at rows that are new.
    if (row.kind === 'loading' || this.options.disabled || !rows.every(({ item }, position) => sameFields(readFields(item), this.rowFields[position]!))) this.cachedRows = undefined
    else {
      const next = rows.slice()
      const stop = rows.findIndex(({ tabIndex }) => tabIndex === 0)
      if (stop >= 0) next[stop] = { ...rows[stop]!, tabIndex: -1 }
      next[index] = { ...row, tabIndex: 0 }
      this.cachedRows = next
    }
    return true
  }

  parentRow(row: TreeRow): TreeRow | undefined {
    const parent = row.kind === 'item' ? this.nodes.get(row.item.value)?.parent : row.item.value
    return parent === undefined ? undefined : this.row(itemKey(parent))
  }

  /** Every change request returns the next keys, or `undefined` when nothing changed. */
  private expand(values: readonly string[], open: boolean): string[] | undefined {
    const next = new Set(this.expandedSet())
    let changed = false
    for (const value of values) {
      const node = this.nodes.get(value)
      if (!node || !this.isExpandable(node) || this.collection.isDisabled(value) || next.has(value) === open) continue
      changed = true
      if (open) next.add(value)
      else next.delete(value)
    }
    if (!changed) return
    if (this.options.expandedKeys === undefined) this.expanded = next
    this.refresh()
    return [...next]
  }
  setExpanded(value: string, open: boolean) { return this.expand([value], open) }
  expandSiblings(value: string) {
    const parent = this.nodes.get(value)?.parent
    return this.expand(parent === undefined ? this.roots : this.nodes.get(parent)!.children, true)
  }

  private select(next: string[] | undefined) {
    if (next && this.options.selectedKeys === undefined) this.selected = next
    if (next) this.refresh()
    return next
  }
  toggleSelected(value: string) { return this.select(this.collection.toggle(value)) }
  selectRange(from: string, to: string, baseline: Iterable<string>) { return this.select(this.collection.selectRange(from, to, baseline)) }
  /** Selects, or clears, the visible items only. */
  toggleAll() { return this.select(this.collection.toggleAll()) }
  has(value: string) { return this.nodes.has(value) }

  /** Messages that arrive before the next paint are read together, so one cannot replace another. */
  private announce(message: string, item?: TreeItem) {
    this.unread.push(item ? `${item.label}: ${message}` : message)
    this.announcement = this.unread.join(' ')
  }
  private announceChildren(item: TreeItem, count: number) {
    this.announce(count ? this.options.loadedContent ?? 'Loaded' : this.emptyText, item)
  }

  /**
   * Load visible branches that are open without children, and drop work that is no longer needed.
   * Call after rendering. Returns whether there is something new to render.
   */
  load(changed: () => void): boolean {
    this.unread = []
    const expanded = this.expandedSet()
    for (const [value, branch] of this.branches) {
      if (branch.status === 'loaded' && this.nodes.has(value)) continue
      const node = this.nodes.get(value)
      // Closing a failed branch forgets the failure, so opening it again is a retry.
      if (node?.pending && (branch.status !== 'error' || expanded.has(value))) continue
      if (branch.status === 'loading') branch.abort.abort()
      this.branches.delete(value)
      // The owner supplied the children.
      if (node && branch.status !== 'error') this.announceChildren(node.item, node.branch.length)
    }
    const { loadChildren } = this.options
    for (const { kind, item } of this.rows) {
      if (kind !== 'loading') continue
      const { value } = item
      const status = this.branches.get(value)?.status
      if (status === 'loading' || status === 'waiting' && !loadChildren) continue
      if (!status) this.announce(this.options.loadingContent ?? 'Loading…', item)
      if (!loadChildren) {
        this.branches.set(value, { status: 'waiting' })
        continue
      }
      const abort = new AbortController()
      this.branches.set(value, { status: 'loading', abort })
      const settle = (branch: TreeBranch) => {
        if (abort.signal.aborted) return
        this.branches.set(value, branch)
        if (branch.status === 'loaded') this.announceChildren(item, branch.children.length)
        else this.announce(this.options.errorContent ?? 'Could not load items. Try again', item)
        this.index()
        changed()
      }
      // The executor turns a synchronous throw into the same rejection.
      new Promise<readonly TreeItem[]>(resolve => { resolve(loadChildren(item, { signal: abort.signal })) }).then(
        children => settle({ status: 'loaded', children }),
        () => settle({ status: 'error' }),
      )
    }
    if (this.hadRows && !this.rows.length) this.announce(this.emptyText)
    this.hadRows = this.rows.length > 0
    return this.unread.length > 0
  }
  retry(value: string) {
    if (this.branches.get(value)?.status !== 'error') return
    this.branches.delete(value)
    this.refresh()
  }
  /** Loaded children survive, so an element that reconnects keeps them. */
  abortLoads() {
    for (const [value, branch] of this.branches) {
      if (branch.status !== 'loading') continue
      branch.abort.abort()
      this.branches.delete(value)
    }
  }
}

/** Keyboard, pointer and focus behavior. Adapters render `state.rows` as direct children of `root`. */
export class TreeController {
  private typeahead = new CollectionTypeahead()
  private focusInside = false
  private lostNode: Element | undefined
  private anchor: string | undefined
  private rangeBaseline: string[] | undefined
  private signal: AbortSignal | undefined

  constructor(readonly state: TreeState, private root: HTMLElement, private render: () => void) {}

  connect(signal: AbortSignal) {
    if (signal.aborted) return
    this.signal = signal
    this.root.addEventListener('click', event => this.click(event), { signal })
    this.root.addEventListener('keydown', event => this.keydown(event), { signal })
    this.root.addEventListener('focusin', event => {
      this.focusInside = true
      this.lostNode = undefined
      const row = this.eventRow(event)
      if (row && this.state.setActive(row.key)) this.render()
    }, { signal })
    this.root.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && this.root.contains(event.relatedTarget)) return
      this.focusInside = false
      this.typeahead.reset()
      this.rangeBaseline = undefined
      if (event.relatedTarget) return
      // Browsers report a node that a renderer removes or moves as an ordinary focus loss. Rendering paints before
      // the microtask, so a node that is still in the document by then was left by the user.
      const node = event.target as Element
      this.lostNode = node
      queueMicrotask(() => { if (this.lostNode === node && node.isConnected) this.lostNode = undefined })
    }, { signal })
    signal.addEventListener('abort', () => { this.focusInside = false; this.state.abortLoads() }, { once: true })
  }

  /** Call after every render, once the rows are in the document. */
  paint() {
    const { signal } = this
    if (!signal || signal.aborted) return
    if (this.state.load(() => { if (!signal.aborted) this.render() })) this.render()
    // The focused row can disappear when its branch closes or the owner removes it, and lose focus when it moves.
    if ((this.focusInside || this.lostNode) && document.activeElement === document.body) {
      if (this.state.rows.length) this.focus()
      else this.focusEmptyMessage()
    }
    this.lostNode = undefined
  }

  /** Every adapter renders the message right after the tree, which is hidden while it is empty. */
  private focusEmptyMessage() {
    const message = this.root.nextElementSibling
    if (!(message instanceof HTMLElement)) return
    message.tabIndex = -1
    message.focus()
    this.focusInside = false
  }

  private node(key: string) {
    const expected = this.root.children[this.state.rows.findIndex(row => row.key === key)]
    if (expected instanceof HTMLElement && expected.dataset.treeKey === key) return expected
    for (const node of this.root.children) if (node instanceof HTMLElement && node.dataset.treeKey === key) return node
    return undefined
  }

  focus(key = this.state.activeRow?.key, options?: FocusOptions) {
    const node = key === undefined ? undefined : this.node(key)
    if (!node) return
    node.focus(options)
    if (!options?.preventScroll) node.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  private eventRow(event: Event): TreeRow | undefined {
    let node = event.target instanceof Element ? event.target : null
    while (node && node.parentElement !== this.root) node = node.parentElement
    return node instanceof HTMLElement ? this.state.row(node.dataset.treeKey) : undefined
  }

  /** Links, buttons and fields in custom item content keep their own keys and clicks. */
  private isEmbeddedControl(event: Event) {
    const control = (event.target as Element).closest('button, input, select, textarea, a[href], [contenteditable="true"]')
    return control !== null && this.root.contains(control)
  }

  private notify(callback: ((keys: string[]) => void) | undefined, keys: string[] | undefined) {
    if (!keys) return
    this.render()
    callback?.(keys)
  }
  private expand(keys: string[] | undefined) { this.notify(this.state.options.onExpandedChange, keys) }
  private select(keys: string[] | undefined) { this.notify(this.state.options.onSelectionChange, keys) }

  private selectRangeTo(value: string) {
    this.rangeBaseline ??= this.state.selectedKeys
    this.select(this.state.selectRange(this.anchor!, value, this.rangeBaseline))
  }

  /** A selected key outlives its item, but a range cannot start from an item that is gone. */
  private rangeAnchor() {
    if (this.anchor !== undefined && !this.state.has(this.anchor)) this.anchor = undefined
    return this.anchor
  }

  private activate(row: TreeRow, range: boolean) {
    const { value } = row.item
    if (row.kind === 'error') {
      this.focus(this.state.parentRow(row)?.key)
      this.state.retry(value)
      this.render()
      return
    }
    if (row.disabled) return
    if (this.state.mode === 'none') this.expand(this.state.setExpanded(value, !row.expanded))
    else if (range && this.rangeAnchor() !== undefined && this.state.mode === 'multiple') this.selectRangeTo(value)
    else {
      this.select(this.state.toggleSelected(value))
      this.anchor = value
      this.rangeBaseline = undefined
    }
    this.state.options.onAction?.(value)
  }

  private click(event: MouseEvent) {
    const row = this.eventRow(event)
    if (!row || row.kind === 'loading' || event.defaultPrevented || this.state.options.disabled || this.isEmbeddedControl(event)) return
    this.typeahead.reset()
    this.focus(row.key)
    if ((event.target as Element).closest('[data-tree-toggle]')) this.expand(this.state.setExpanded(row.item.value, !row.expanded))
    else this.activate(row, event.shiftKey)
  }

  private keydown(event: KeyboardEvent) {
    const row = this.eventRow(event)
    if (!row || event.defaultPrevented || event.isComposing || this.state.options.disabled || this.isEmbeddedControl(event)) return
    const multiple = this.state.mode === 'multiple'
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'a' && multiple) {
      event.preventDefault()
      this.rangeBaseline = undefined
      this.select(this.state.toggleAll())
      return
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      this.typeahead.reset()
      if (!event.repeat) this.activate(row, event.shiftKey)
      return
    }
    if (event.key === '*' && row.kind === 'item') {
      event.preventDefault()
      this.typeahead.reset()
      this.expand(this.state.expandSiblings(row.item.value))
      return
    }
    const step = inlineArrowStep(event.key, this.root)
    if (step) {
      event.preventDefault()
      this.typeahead.reset()
      this.rangeBaseline = undefined
      if (step === 1) {
        if (row.expandable && !row.expanded) this.expand(this.state.setExpanded(row.item.value, true))
        else if (row.expanded) {
          const child = this.state.rows[this.state.rows.findIndex(({ key }) => key === row.key) + 1]
          if (child && child.kind !== 'loading') this.focus(child.key)
        }
      } else if (row.expanded && !row.disabled) this.expand(this.state.setExpanded(row.item.value, false))
      else this.focus(this.state.parentRow(row)?.key ?? row.key)
      return
    }
    const isNavKey = event.key === 'Home' || event.key === 'End' || event.key === 'ArrowDown' || event.key === 'ArrowUp'
    if (!isNavKey && event.key.length !== 1) return
    const rows = this.state.rows.filter(({ kind }) => kind !== 'loading')
    let next: TreeRow | undefined
    if (event.key === 'Home') next = rows[0]
    else if (event.key === 'End') next = rows.at(-1)
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const index = rows.findIndex(({ key }) => key === row.key)
      next = event.key === 'ArrowDown' ? rows[Math.min(index + 1, rows.length - 1)] : rows[Math.max(index - 1, 0)]
    } else {
      const items = rows.filter(({ kind }) => kind === 'item').map(({ key, item }) => ({ key, textValue: item.textValue ?? item.label }))
      // An error row is not searchable, so its parent holds the place.
      const match = this.typeahead.search(items, itemKey(row.item.value), event.key)
      if (match === undefined) return
      event.preventDefault()
      this.rangeBaseline = undefined
      this.focus(match)
      return
    }
    if (!next) return
    event.preventDefault()
    this.typeahead.reset()
    this.focus(next.key)
    if (event.shiftKey && multiple && next.kind === 'item') {
      if (this.rangeAnchor() === undefined && row.kind === 'item') {
        this.anchor = row.item.value
        this.rangeBaseline = undefined
      }
      if (this.anchor !== undefined) this.selectRangeTo(next.item.value)
    } else this.rangeBaseline = undefined
  }
}
