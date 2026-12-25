import { ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions, PopoverPlacement, SemanticColor } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'

export type { ConfirmPopoverOptions } from '@umstack/core'

export class UmConfirmPopover extends HTMLElement {
  static observedAttributes = [
    'open', 'default-open', 'title', 'description', 'confirm-label', 'cancel-label',
    'color', 'placement', 'show-arrow', 'loading', 'disabled', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: ConfirmPopoverController | undefined
  private confirmHandler: ConfirmPopoverOptions['onConfirm']
  private cancelHandler: ConfirmPopoverOptions['onCancel']

  get open(): boolean | undefined { return this.hasAttribute('open') ? true : undefined }
  set open(value: boolean | undefined) {
    if (value === undefined) this.removeAttribute('open')
    else this.toggleAttribute('open', value)
  }
  get onConfirm() { return this.confirmHandler }
  set onConfirm(fn: ConfirmPopoverOptions['onConfirm']) { this.confirmHandler = fn; this.controller?.sync() }
  get onCancel() { return this.cancelHandler }
  set onCancel(fn: ConfirmPopoverOptions['onCancel']) { this.cancelHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      const existing = [...this.childNodes]
      this.root = document.createElement('div')
      this.root.className = 'confirm-popover-root'
      const trigger = document.createElement('span')
      trigger.className = 'confirm-popover-trigger'
      trigger.append(...existing)
      this.root.append(trigger)
      this.append(this.root)
      this.controller = new ConfirmPopoverController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): ConfirmPopoverOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    return {
      open: this.hasAttribute('open') ? this.getAttribute('open') !== 'false' : undefined,
      defaultOpen: this.hasAttribute('default-open'),
      title: attr('title'),
      description: attr('description'),
      confirmLabel: attr('confirm-label'),
      cancelLabel: attr('cancel-label'),
      color: attr('color') as SemanticColor | undefined,
      placement: attr('placement') as PopoverPlacement | undefined,
      showArrow: this.getAttribute('show-arrow') !== 'false',
      loading: this.hasAttribute('loading'),
      disabled: this.hasAttribute('disabled'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true }))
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
