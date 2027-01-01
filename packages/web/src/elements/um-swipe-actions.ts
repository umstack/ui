import { SwipeActionsController } from '@umstack/core'
import type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/swipe-actions'
import { ChildAdopter } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'

export class UmSwipeActions extends HTMLElement {
  static observedAttributes = ['menu-label', 'threshold', 'disabled', 'disable-animation']

  private root: HTMLDivElement | undefined
  private adopter: ChildAdopter | undefined
  private controller: SwipeActionsController | undefined
  private stopI18n: (() => void) | undefined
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
      this.root = document.createElement('div')
      this.root.className = 'swipe-actions'
      const content = document.createElement('div')
      content.className = 'swipe-actions-content'
      this.root.append(content)
      this.append(this.root)
      this.adopter = new ChildAdopter(this, this.root, () => content)
      this.controller = new SwipeActionsController(this.root, () => this.options())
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

  private options(): SwipeActionsOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const threshold = attr('threshold')
    return {
      i18n: getElementI18n(this),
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
