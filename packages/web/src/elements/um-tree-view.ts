import '@umstack/core/css/tree-view'
import { TreeController, TreeState } from '@umstack/core'
import type { TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { parseStringArray } from './attributes.js'

export type { TreeItem, TreeRow }
export type TreeItemRenderer = (item: TreeItem, row: TreeRow) => Node | string

function isTreeItem(value: unknown): value is TreeItem {
  const item = value as TreeItem | null
  return typeof item?.value === 'string' && typeof item.label === 'string'
    && (item.children === undefined || Array.isArray(item.children) && item.children.every(isTreeItem))
}

function parseItems(raw: string | null): TreeItem[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(value) ? value.filter(isTreeItem) : []
  } catch { return [] }
}

export class UmTreeView extends HTMLElement {
  static observedAttributes = ['items', 'expanded-keys', 'selected-keys', 'disabled-keys', 'selection-mode', 'disabled',
    'disallow-empty-selection', 'label', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'loading-content', 'loaded-content', 'error-content', 'empty-content']
  private _state: TreeState | undefined
  private _controller: TreeController | undefined
  private _lifecycle: AbortController | undefined
  private _root: HTMLDivElement | undefined
  private _tree: HTMLDivElement | undefined
  private _empty: HTMLDivElement | undefined
  private _status: HTMLSpanElement | undefined
  private _items: readonly TreeItem[] = []
  private _loadChildren: TreeOptions['loadChildren']
  private _renderItem: TreeItemRenderer | undefined
  private _rows = new Map<string, { node: HTMLDivElement; signature: string; item: TreeItem }>()

  get items() { return [...this._items] }
  set items(value: readonly TreeItem[]) { this._items = [...value]; this.sync() }
  get loadChildren() { return this._loadChildren }
  set loadChildren(value: TreeOptions['loadChildren']) { this._loadChildren = value; this.sync() }
  get renderItem() { return this._renderItem }
  set renderItem(value: TreeItemRenderer | undefined) { this._renderItem = value; this._rows.clear(); this._tree?.replaceChildren(); this.patch() }
  get expandedKeys() { return this._state?.expandedKeys ?? this.initialKeys('expanded-keys') }
  set expandedKeys(value: Iterable<string>) {
    if (this._state) { this._state.setExpandedKeys(value); this.patch() }
    else this.setAttribute('expanded-keys', JSON.stringify([...value]))
  }
  get selectedKeys() { return this._state?.selectedKeys ?? this.initialKeys('selected-keys') }
  set selectedKeys(value: Iterable<string>) {
    if (this._state) { this._state.setSelectedKeys(value); this.patch() }
    else this.setAttribute('selected-keys', JSON.stringify([...value]))
  }
  get disabledKeys() { return parseStringArray(this.getAttribute('disabled-keys')) }
  set disabledKeys(value: Iterable<string>) { this.setAttribute('disabled-keys', JSON.stringify([...value])) }
  override focus(options?: FocusOptions) { this._controller?.focus(undefined, options) }

  connectedCallback() {
    if (!this._state) {
      this._state = new TreeState({
        ...this.options(),
        defaultExpandedKeys: this.initialKeys('expanded-keys'),
        defaultSelectedKeys: this.initialKeys('selected-keys'),
      })
      this.build()
    }
    this._lifecycle?.abort()
    this._lifecycle = new AbortController()
    this._controller!.connect(this._lifecycle.signal)
    this.patch()
  }
  disconnectedCallback() { this._lifecycle?.abort() }
  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'items') this._items = parseItems(value)
    if (name === 'expanded-keys') this._state?.setExpandedKeys(parseStringArray(value))
    if (name === 'selected-keys') this._state?.setSelectedKeys(parseStringArray(value))
    this.sync()
  }

  private initialKeys(name: string) { return parseStringArray(this.getAttribute(name) ?? this.getAttribute(`default-${name}`)) }
  private emit(name: string, detail: object) { this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true })) }
  private options(): TreeOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      items: this._items,
      selectionMode: text('selection-mode') as TreeOptions['selectionMode'],
      disabledKeys: this.disabledKeys,
      disabled: this.hasAttribute('disabled'),
      disallowEmptySelection: this.hasAttribute('disallow-empty-selection'),
      loadChildren: this._loadChildren,
      loadingContent: text('loading-content'),
      loadedContent: text('loaded-content'),
      errorContent: text('error-content'),
      emptyContent: text('empty-content'),
      onExpandedChange: expandedKeys => this.emit('um-expanded-change', { expandedKeys }),
      onSelectionChange: selectedKeys => this.emit('um-selection-change', { selectedKeys }),
      onAction: key => this.emit('um-action', { key }),
    }
  }

  private build() {
    this._root = document.createElement('div')
    this._root.className = 'tree-view'
    this._tree = document.createElement('div')
    this._tree.className = 'tree-view-items'
    this._tree.setAttribute('role', 'tree')
    this._empty = document.createElement('div')
    this._empty.className = 'tree-view-empty'
    this._status = document.createElement('span')
    this._status.className = 'tree-view-announcement'
    this._status.setAttribute('role', 'status')
    this._root.append(this._tree, this._empty, this._status)
    this.replaceChildren(this._root)
    this._controller = new TreeController(this._state!, this._tree, () => this.patch())
  }

  private sync() {
    if (!this._state) return
    this._state.sync(this.options())
    this.patch()
  }

  private createContent(row: TreeRow): Node[] {
    const toggle = document.createElement('span')
    toggle.className = 'tree-view-toggle'
    const content = document.createElement('span')
    content.className = 'tree-view-content'
    if (row.kind === 'item' && this._renderItem) content.append(this._renderItem(row.item, row))
    else {
      content.textContent = row.text
      if (row.kind === 'item' && row.item.description) {
        const description = document.createElement('span')
        description.className = 'tree-view-description'
        description.textContent = row.item.description
        content.append(description)
      }
    }
    return [toggle, content]
  }

  private patch() {
    if (!this._state || !this._tree) return
    const { rows, options, mode, announcement, emptyText } = this._state
    const setAttribute = (node: HTMLElement, name: string, value: string | null | undefined) => {
      if (value === null || value === undefined) node.removeAttribute(name)
      else if (node.getAttribute(name) !== value) node.setAttribute(name, value)
    }
    setAttribute(this._root!, 'data-disabled', options.disabled ? 'true' : undefined)
    setAttribute(this._tree, 'aria-label', this.getAttribute('aria-label') ?? this.getAttribute('label'))
    for (const name of ['aria-labelledby', 'aria-describedby']) setAttribute(this._tree, name, this.getAttribute(name))
    setAttribute(this._tree, 'aria-multiselectable', mode === 'multiple' ? 'true' : undefined)
    setAttribute(this._tree, 'aria-disabled', options.disabled ? 'true' : undefined)
    this._tree.hidden = !rows.length
    this._empty!.hidden = rows.length > 0
    this._empty!.textContent = emptyText
    if (this._status!.textContent !== announcement) this._status!.textContent = announcement

    // Remove first: the rows that stay are then never moved, so the focused one keeps focus.
    const keys = new Set(rows.map(row => row.key))
    for (const [key, { node }] of this._rows) if (!keys.has(key)) { node.remove(); this._rows.delete(key) }
    rows.forEach((row, index) => {
      const signature = JSON.stringify([row.text, row.item.description, row.expandable, this._renderItem ? [row.level, row.selected, row.expanded, row.disabled] : 0])
      let entry = this._rows.get(row.key)
      if (!entry) {
        const node = document.createElement('div')
        node.className = 'tree-view-item'
        entry = { node, signature: '', item: row.item }
        this._rows.set(row.key, entry)
      }
      const { node } = entry
      if (entry.signature !== signature || this._renderItem && entry.item !== row.item) {
        node.replaceChildren(...this.createContent(row))
        entry.signature = signature
        entry.item = row.item
      }
      for (const [name, value] of Object.entries(row.attributes)) setAttribute(node, name, value)
      const toggle = node.firstElementChild as HTMLElement
      for (const [name, value] of Object.entries(row.toggleAttributes)) setAttribute(toggle, name, value)
      if (row.kind !== 'loading') setAttribute(node, 'tabindex', String(row.tabIndex))
      node.style.setProperty('--tree-view-level', String(row.level))
      if (this._tree!.children[index] !== node) this._tree!.insertBefore(node, this._tree!.children[index] ?? null)
    })
    this._controller!.paint()
  }
}
