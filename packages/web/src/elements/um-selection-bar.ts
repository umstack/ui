import { SelectionBarController } from '@umstack/core'
import type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'
import '@umstack/core/css/selection-bar'
import { ChildAdopter } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'

export class UmSelectionBar extends HTMLElement {
  static observedAttributes = [
    'count', 'total', 'open', 'placement', 'label', 'clear-label',
    'select-all-label', 'dismiss-on-escape', 'show-select-all', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private adopter: ChildAdopter | undefined
  private controller: SelectionBarController | undefined
  private stopI18n: (() => void) | undefined
  private actionItems: readonly SelectionBarAction[] = []
  private countFormatter: SelectionBarOptions['formatCount']
  private actionHandler: SelectionBarOptions['onAction']
  private clearHandler: SelectionBarOptions['onClear']
  private selectAllHandler: SelectionBarOptions['onSelectAll']

  get actions() { return this.actionItems }
  set actions(value: readonly SelectionBarAction[]) { this.actionItems = [...value]; this.controller?.sync() }
  get count() { return Number(this.getAttribute('count') ?? 0) }
  set count(value: number) { this.setAttribute('count', String(value)) }
  get formatCount() { return this.countFormatter }
  set formatCount(fn: SelectionBarOptions['formatCount']) { this.countFormatter = fn; this.controller?.sync() }
  get onAction() { return this.actionHandler }
  set onAction(fn: SelectionBarOptions['onAction']) { this.actionHandler = fn; this.controller?.sync() }
  get onClear() { return this.clearHandler }
  set onClear(fn: SelectionBarOptions['onClear']) { this.clearHandler = fn; this.controller?.sync() }
  get onSelectAll() { return this.selectAllHandler }
  set onSelectAll(fn: SelectionBarOptions['onSelectAll']) { this.selectAllHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      const root = this.root = document.createElement('div')
      root.className = 'selection-bar'
      this.append(root)
      let slot: HTMLDivElement | undefined
      this.adopter = new ChildAdopter(this, root, () => {
        if (!slot) {
          slot = document.createElement('div')
          slot.className = 'selection-bar-slot'
          root.append(slot)
        }
        return slot
      })
      this.controller = new SelectionBarController(this.root, () => this.options())
    }
    this.adopter!.connect()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.adopter?.disconnect()
    this.controller?.disconnect()
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): SelectionBarOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const totalAttr = attr('total')
    const placement = attr('placement')
    return {
      i18n: getElementI18n(this),
      count: Number(attr('count') ?? 0),
      total: totalAttr !== undefined ? Number(totalAttr) : undefined,
      open: this.hasAttribute('open') ? this.getAttribute('open') !== 'false' : undefined,
      placement: placement === 'top' || placement === 'inline' ? placement : 'bottom',
      label: attr('label'),
      formatCount: this.countFormatter,
      clearLabel: attr('clear-label'),
      selectAllLabel: attr('select-all-label'),
      actions: this.actionItems,
      dismissOnEscape: this.getAttribute('dismiss-on-escape') !== 'false',
      disableAnimation: this.hasAttribute('disable-animation'),
      onAction: (id, action) => {
        this.dispatchEvent(new CustomEvent('um-action', { detail: { id, action }, bubbles: true, composed: true }))
        this.actionHandler?.(id, action)
      },
      onClear: () => {
        this.dispatchEvent(new CustomEvent('um-clear', { bubbles: true, composed: true }))
        this.clearHandler?.()
      },
      onSelectAll: this.selectAllHandler || this.hasAttribute('show-select-all')
        ? () => {
            this.dispatchEvent(new CustomEvent('um-select-all', { bubbles: true, composed: true }))
            this.selectAllHandler?.()
          }
        : undefined,
    }
  }
}
