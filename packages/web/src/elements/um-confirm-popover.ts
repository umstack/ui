import { ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions, PopoverPlacement, SemanticColor } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'
import { ChildAdopter } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ConfirmPopoverOptions } from '@umstack/core'

export class UmConfirmPopover extends HTMLElement {
  static observedAttributes = [
    'open', 'title', 'description', 'confirm-label', 'cancel-label',
    'color', 'placement', 'show-arrow', 'loading', 'disabled', 'failed-label', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private adopter: ChildAdopter | undefined
  private controller: ConfirmPopoverController | undefined
  private stopI18n: (() => void) | undefined
  private confirmHandler: ConfirmPopoverOptions['onConfirm']
  private cancelHandler: ConfirmPopoverOptions['onCancel']

  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  get onConfirm() { return this.confirmHandler }
  set onConfirm(fn: ConfirmPopoverOptions['onConfirm']) { this.confirmHandler = fn; this.controller?.sync() }
  get onCancel() { return this.cancelHandler }
  set onCancel(fn: ConfirmPopoverOptions['onCancel']) { this.cancelHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'confirm-popover-root'
      const content = document.createElement('span')
      content.className = 'confirm-popover-trigger'
      this.root.append(content)
      this.append(this.root)
      this.adopter = new ChildAdopter(this, this.root, () => content)
      if (this.hasAttribute('default-open')) this.open = true
      this.controller = new ConfirmPopoverController(this.root, () => this.options())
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

  private options(): ConfirmPopoverOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    return {
      i18n: getElementI18n(this),
      open: this.open,
      title: attr('title'),
      description: attr('description'),
      confirmLabel: attr('confirm-label'),
      cancelLabel: attr('cancel-label'),
      color: attr('color') as SemanticColor | undefined,
      placement: attr('placement') as PopoverPlacement | undefined,
      showArrow: this.getAttribute('show-arrow') !== 'false',
      loading: this.hasAttribute('loading'),
      disabled: this.hasAttribute('disabled'),
      failedLabel: attr('failed-label'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        const accepted = this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true, cancelable: true }))
        if (accepted) this.open = open
      },
      onConfirm: () => {
        this.dispatchEvent(new CustomEvent('um-confirm', { bubbles: true, composed: true }))
        return this.confirmHandler?.()
      },
      onCancel: () => {
        this.dispatchEvent(new CustomEvent('um-cancel', { bubbles: true, composed: true }))
        this.cancelHandler?.()
      },
    }
  }
}
