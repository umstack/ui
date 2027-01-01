import {
  acceptsSelection,
  flattenTocItems,
  resolveTocActiveId,
  TableOfContentsController,
  type FlatTocItem,
  type TableOfContentsOptions,
  type TocItem,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/table-of-contents'

export type { FlatTocItem, TableOfContentsOptions, TocItem }

function parseItems(raw: string | null): TocItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export class UmTableOfContents extends HTMLElement {
  static observedAttributes = ['items', 'label', 'title', 'active-id', 'default-active-id', 'offset']

  private _items: readonly TocItem[] = []
  private _renderedItems: readonly TocItem[] | undefined
  private _flat: FlatTocItem[] = []
  private _internalId: string | undefined
  private _initialized = false
  private _nav: HTMLElement | undefined
  private _titleEl: HTMLParagraphElement | undefined
  private _list: HTMLOListElement | undefined
  private _controller: TableOfContentsController | undefined
  private _stopI18n: (() => void) | undefined

  get items(): readonly TocItem[] {
    return this._items
  }

  set items(value: readonly TocItem[]) {
    const next = Array.isArray(value) ? value : []
    if (next === this._items) return
    this._items = next
    this._flat = flattenTocItems(next)
    this._renderedItems = undefined
    if (this.isConnected && this._nav) {
      this._render()
      this._controller?.refresh()
    }
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      this._internalId = this.getAttribute('default-active-id') ?? undefined
      if (this._items.length === 0 && this.hasAttribute('items')) {
        this._items = parseItems(this.getAttribute('items'))
        this._flat = flattenTocItems(this._items)
      }
    }
    if (!this._nav) {
      const nav = document.createElement('nav')
      nav.className = 'toc'
      const title = document.createElement('p')
      title.className = 'toc-title'
      const ol = document.createElement('ol')
      ol.className = 'toc-list'
      nav.append(title, ol)
      this._nav = nav
      this._titleEl = title
      this._list = ol
      this.replaceChildren(nav)
    }
    this._render()
    this._controller?.disconnect()
    this._controller = new TableOfContentsController({
      getItems: () => this._flat,
      getOffset: () => {
        const raw = Number(this.getAttribute('offset'))
        return Number.isFinite(raw) && raw > 0 ? raw : 96
      },
      onActive: id => this._setActive(id),
    })
    this._controller.connect()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.disconnect()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'items') {
      this._items = parseItems(newValue)
      this._flat = flattenTocItems(this._items)
      this._renderedItems = undefined
    }
    if (name === 'active-id' && newValue === null && oldValue !== null) this._internalId = oldValue
    if (this.isConnected && this._nav) {
      this._render()
      if (name === 'items') this._controller?.refresh()
    }
  }

  private _setActive(id: string) {
    if (!this.hasAttribute('active-id')) {
      this._internalId = id
      this._syncActive()
    }
    this.dispatchEvent(new CustomEvent('um-active-change', { detail: { id }, bubbles: true }))
  }

  private _syncActive() {
    if (!this._list) return
    const active = resolveTocActiveId(this._flat, this.getAttribute('active-id') ?? undefined, this._internalId)
    for (const link of this._list.querySelectorAll<HTMLAnchorElement>('.toc-link')) {
      const isActive = link.dataset.id === active
      if (isActive) {
        link.dataset.active = 'true'
        link.setAttribute('aria-current', 'location')
      } else {
        delete link.dataset.active
        link.removeAttribute('aria-current')
      }
    }
  }

  private _render() {
    const nav = this._nav!
    nav.setAttribute('aria-label', this.getAttribute('label') || getElementI18n(this).t('navigation.onThisPage', 'On this page'))
    const title = this.getAttribute('title') || ''
    this._titleEl!.textContent = title
    this._titleEl!.hidden = !title

    if (this._renderedItems === this._items && this._list!.children.length === this._flat.length) {
      this._syncActive()
      return
    }
    this._renderedItems = this._items

    const nodes = this._flat.map(item => {
      const li = document.createElement('li')
      li.className = 'toc-item'
      const a = document.createElement('a')
      a.className = 'toc-link'
      a.href = `#${item.id}`
      a.dataset.id = item.id
      if (item.depth > 0) a.dataset.depth = String(item.depth)
      a.textContent = item.label
      a.addEventListener('click', event => { if (acceptsSelection(event)) this._controller?.choose(item.id) })
      li.appendChild(a)
      return li
    })
    this._list!.replaceChildren(...nodes)
    this._syncActive()
  }
}
