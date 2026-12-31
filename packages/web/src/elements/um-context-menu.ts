import { ContextMenuController } from '@umstack/core'
import type { ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'
import { adoptChildren, createPart, flagAttribute, listAttribute, upgradeProperties } from './slotted.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/context-menu'

export type { ContextMenuAction, ContextMenuItem, ContextMenuLabels, ContextMenuOptions } from '@umstack/core'

/**
 * Menu for a right click, a long press, or Shift+F10 on its children (`<um-context-menu>`). Fires `um-action` with
 * `{ key, target }` and `um-open-change` with `{ open }`.
 */
export class UmContextMenu extends HTMLElement {
  static observedAttributes = ['items', 'label', 'disabled']

  private _items: readonly ContextMenuItem[] = []
  private _labels: Partial<ContextMenuLabels> | undefined
  private root: HTMLElement | undefined
  private popup = createPart('div', 'dropdown context-menu-popup')
  private controller: ContextMenuController | undefined
  private stopI18n: (() => void) | undefined
  private stopAdopting: (() => void) | undefined

  get items(): readonly ContextMenuItem[] { return this._items }
  set items(value: readonly ContextMenuItem[]) { this._items = Array.isArray(value) ? value : []; this.controller?.sync() }
  get labels(): Partial<ContextMenuLabels> | undefined { return this._labels }
  set labels(value: Partial<ContextMenuLabels> | undefined) { this._labels = value; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      upgradeProperties(this, ['items', 'labels'])
      this.root = createPart('div', 'context-menu')
      this.popup.setAttribute('popover', 'manual')
      this.root.append(this.popup)
      this.controller = new ContextMenuController(this.root, () => this.readOptions())
      this.append(this.root)
    }
    this.stopAdopting?.()
    this.stopAdopting = adoptChildren(this, this.root, node => this.popup.before(node))
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.stopAdopting?.()
    this.stopAdopting = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, _old: string | null, value: string | null) {
    if (name === 'items') this._items = listAttribute<ContextMenuItem>(value)
    this.controller?.sync()
  }

  private readOptions(): ContextMenuOptions {
    return {
      items: this._items,
      label: this.getAttribute('label') ?? undefined,
      disabled: flagAttribute(this, 'disabled'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onAction: action => this.emit('um-action', action),
      onOpenChange: open => this.emit('um-open-change', { open }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }
}
