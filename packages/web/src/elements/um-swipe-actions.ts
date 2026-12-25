import { SwipeActionsController } from '@umstack/core'
import type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'

export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'

export class UmSwipeActions extends HTMLElement {
  static observedAttributes = ['menu-label', 'threshold', 'disabled', 'disable-animation']

  private root: HTMLDivElement | undefined
  private controller: SwipeActionsController | undefined
  private leading: readonly SwipeActionItem[] = []
  private trailing: readonly SwipeActionItem[] = []
  private actionHandler: SwipeActionsOptions['onAction']

  get leadingActions() { return this.leading }
  set leadingActions(value: readonly SwipeActionItem[]) { this.leading = [...value]; this.controller?.sync() }
  get trailingActions() { return this.trailing }
  set trailingActions(value: readonly SwipeActionItem[]) { this.trailing = [...value]; this.controller?.sync() }
  get onAction() { return this.actionHandler }
  set onAction(fn: SwipeActionsOptions['onAction']) { this.actionHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      const existing = [...this.childNodes]
      this.root = document.createElement('div')
      this.root.className = 'swipe-actions'
      const content = document.createElement('div')
      content.className = 'swipe-actions-content'
      content.append(...existing)
      this.root.append(content)
      this.append(this.root)
      this.controller = new SwipeActionsController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): SwipeActionsOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const threshold = attr('threshold')
    return {
      leadingActions: this.leading,
      trailingActions: this.trailing,
      menuLabel: attr('menu-label'),
      threshold: threshold !== undefined ? Number(threshold) : undefined,
      disabled: this.hasAttribute('disabled'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onAction: (id, action) => {
        this.dispatchEvent(new CustomEvent('um-action', { detail: { id, action }, bubbles: true, composed: true }))
        this.actionHandler?.(id, action)
      },
    }
  }
}
