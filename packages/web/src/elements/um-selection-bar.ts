import { SelectionBarController } from '@umstack/core'
import type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'
import '@umstack/core/css/selection-bar'

export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'

export class UmSelectionBar extends HTMLElement {
  static observedAttributes = [
    'count', 'total', 'open', 'placement', 'label', 'clear-label',
    'select-all-label', 'dismiss-on-escape', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: SelectionBarController | undefined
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
      const existing = [...this.childNodes]
      this.root = document.createElement('div')
      this.root.className = 'selection-bar'
      if (existing.length) {
        const slot = document.createElement('div')
        slot.className = 'selection-bar-slot'
        slot.append(...existing)
        this.root.append(slot)
      }
      this.append(this.root)
      this.controller = new SelectionBarController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): SelectionBarOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const totalAttr = attr('total')
    const placement = attr('placement')
    return {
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
      onSelectAll: this.selectAllHandler
        ? () => {
            this.dispatchEvent(new CustomEvent('um-select-all', { bubbles: true, composed: true }))
            this.selectAllHandler?.()
          }
        : undefined,
    }
  }
}
