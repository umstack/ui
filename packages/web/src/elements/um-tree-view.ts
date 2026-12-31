import '@umstack/core/css/tree-view'
import { TreeController, TreeState } from '@umstack/core'
import type { TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { parseStringArray } from './attributes.js'
import { setAttr } from './dom.js'
import { parseTreeItems, TreeRowElements } from './tree-rows.js'
import type { TreeItemRenderer } from './tree-rows.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { TreeItem, TreeRow }
export type { TreeItemRenderer }

export class UmTreeView extends HTMLElement {
  static observedAttributes = ['items', 'expanded-keys', 'selected-keys', 'disabled-keys', 'selection-mode', 'disabled',
    'disallow-empty-selection', 'label', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'loading-content', 'loaded-content', 'error-content', 'empty-content']
  private _state: TreeState | undefined
  private _controller: TreeController | undefined
  private _lifecycle: AbortController | undefined
  private _stopI18n: (() => void) | undefined
  private _root: HTMLDivElement | undefined
  private _tree: HTMLDivElement | undefined
  private _empty: HTMLDivElement | undefined
  private _status: HTMLSpanElement | undefined
  private _items: readonly TreeItem[] = []
  private _loadChildren: TreeOptions['loadChildren']
  private _renderItem: TreeItemRenderer | undefined
  private _rows: TreeRowElements | undefined

  get items() { return [...this._items] }
  set items(value: readonly TreeItem[]) { this._items = [...value]; this.sync() }
  get loadChildren() { return this._loadChildren }
  set loadChildren(value: TreeOptions['loadChildren']) { this._loadChildren = value; this.sync() }
  get renderItem() { return this._renderItem }
  set renderItem(value: TreeItemRenderer | undefined) { this._renderItem = value; this._rows?.clear(); this.patch() }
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
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this.sync())
    this.sync()
  }
  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._lifecycle?.abort()
  }
  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'items') this._items = parseTreeItems(value)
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
      i18n: getElementI18n(this),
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
    this._rows = new TreeRowElements(this._tree)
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

  private patch() {
    if (!this._state || !this._tree) return
    const { rows, options, mode, announcement, emptyText } = this._state
    setAttr(this._root!, 'data-disabled', options.disabled ? 'true' : null)
    setAttr(this._tree, 'aria-label', this.getAttribute('aria-label') ?? this.getAttribute('label'))
    for (const name of ['aria-labelledby', 'aria-describedby']) setAttr(this._tree, name, this.getAttribute(name))
    setAttr(this._tree, 'aria-multiselectable', mode === 'multiple' ? 'true' : null)
    setAttr(this._tree, 'aria-disabled', options.disabled ? 'true' : null)
    this._tree.hidden = !rows.length
    this._empty!.hidden = rows.length > 0
    this._empty!.textContent = emptyText
    if (this._status!.textContent !== announcement) this._status!.textContent = announcement

    this._rows!.patch(rows, this._renderItem)
    this._controller!.paint()
  }
}
