import { ImageGalleryController } from '@umstack/core'
import type { ImageGalleryItem, ImageGalleryLabels, ImageGalleryOptions } from '@umstack/core'
import '@umstack/core/css/image-gallery'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ImageGalleryItem, ImageGalleryLabels, ImageGalleryOptions } from '@umstack/core'

function parseNum(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

function parseBoolAttr(el: HTMLElement, name: string): boolean | undefined {
  if (!el.hasAttribute(name)) return undefined
  const raw = el.getAttribute(name)
  return raw !== 'false'
}

/**
 * Responsive thumbnail grid with a native modal `<dialog>` full-screen viewer.
 * Fires `um-index-change` with `{ index }` and `um-open-change` with `{ open }`.
 */
export class UmImageGallery extends HTMLElement {
  static observedAttributes = ['items', 'label', 'columns', 'index', 'default-index', 'open', 'default-open', 'loop', 'zoomable']

  private _items: readonly ImageGalleryItem[] | undefined
  private _index: number | undefined
  private _open: boolean | undefined
  private _labels: Partial<ImageGalleryLabels> | undefined
  private root: HTMLElement | undefined
  private controller: ImageGalleryController | undefined
  private stopI18n: (() => void) | undefined

  get items(): readonly ImageGalleryItem[] {
    if (this._items !== undefined) return this._items
    const raw = this.getAttribute('items')
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch { return [] }
  }
  set items(v: readonly ImageGalleryItem[]) { this._items = v; this.controller?.sync() }

  get index(): number | undefined { return this._index !== undefined ? this._index : parseNum(this.getAttribute('index')) }
  set index(v: number | undefined) { this._index = v; this.controller?.sync() }

  get open(): boolean | undefined { return this._open !== undefined ? this._open : parseBoolAttr(this, 'open') }
  set open(v: boolean | undefined) { this._open = v; this.controller?.sync() }

  get labels(): Partial<ImageGalleryLabels> | undefined { return this._labels }
  set labels(v: Partial<ImageGalleryLabels> | undefined) { this._labels = v; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['items', 'index', 'open', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'image-gallery'
      this.append(this.root)
      this.controller = new ImageGalleryController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string) {
    if (name === 'items') this._items = undefined
    else if (name === 'index') this._index = undefined
    else if (name === 'open') this._open = undefined
    this.controller?.sync()
  }

  private options(): ImageGalleryOptions {
    return {
      items: this.items,
      label: this.getAttribute('label') ?? undefined,
      columns: parseNum(this.getAttribute('columns')),
      index: this.index,
      defaultIndex: parseNum(this.getAttribute('default-index')),
      open: this.open,
      defaultOpen: parseBoolAttr(this, 'default-open'),
      loop: parseBoolAttr(this, 'loop'),
      zoomable: parseBoolAttr(this, 'zoomable'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onIndexChange: index => {
        this.dispatchEvent(new CustomEvent('um-index-change', { detail: { index }, bubbles: true, composed: true }))
      },
      onOpenChange: open => {
        this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true }))
      },
    }
  }
}
