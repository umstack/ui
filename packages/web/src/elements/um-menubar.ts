import { MenubarController } from '@umstack/core'
import type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'
import { createPart, listAttribute, upgradeProperties } from './slotted.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/menubar'

export type { MenubarItem, MenubarLabels, MenubarOptions } from '@umstack/core'

/** Row of menus (`<um-menubar>`). Fires `um-action` with `{ key }` and `um-open-change` with `{ open }`. */
export class UmMenubar extends HTMLElement {
  static observedAttributes = ['items', 'label']

  private _items: readonly MenubarItem[] = []
  private _labels: Partial<MenubarLabels> | undefined
  private root: HTMLElement | undefined
  private controller: MenubarController | undefined
  private stopI18n: (() => void) | undefined

  get items(): readonly MenubarItem[] { return this._items }
  set items(value: readonly MenubarItem[]) { this._items = Array.isArray(value) ? value : []; this.controller?.sync() }
  get labels(): Partial<MenubarLabels> | undefined { return this._labels }
  set labels(value: Partial<MenubarLabels> | undefined) { this._labels = value; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      upgradeProperties(this, ['items', 'labels'])
      this.root = createPart('div', 'menubar')
      this.append(this.root)
      this.controller = new MenubarController(this.root, () => this.readOptions())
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

  attributeChangedCallback(name: string, _old: string | null, value: string | null) {
    if (name === 'items') this._items = listAttribute<MenubarItem>(value)
    this.controller?.sync()
  }

  private readOptions(): MenubarOptions {
    return {
      items: this._items,
      label: this.getAttribute('label') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onAction: key => this.emit('um-action', { key }),
      onOpenChange: open => this.emit('um-open-change', { open }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }
}
