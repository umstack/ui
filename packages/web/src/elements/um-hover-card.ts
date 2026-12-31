import { HoverCardController } from '@umstack/core'
import type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'
import { adoptChildren, createPart, flagAttribute, numberAttribute, slotOf, upgradeProperties } from './slotted.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/hover-card'

export type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'

/**
 * Card that opens when the pointer or the keyboard focus rests on a link (`<um-hover-card>`). Children with
 * `slot="content"` go into the card. Set `open="true"` or `open="false"` to control it. Fires `um-open-change` with `{ open }`.
 */
export class UmHoverCard extends HTMLElement {
  static observedAttributes = ['open', 'default-open', 'placement', 'open-delay', 'close-delay', 'disabled', 'label']

  private _labels: Partial<HoverCardLabels> | undefined
  private root: HTMLElement | undefined
  private trigger = createPart('span', 'hover-card-trigger')
  private panel = createPart('span', 'hover-card-panel')
  private controller: HoverCardController | undefined
  private stopI18n: (() => void) | undefined
  private stopAdopting: (() => void) | undefined

  get labels(): Partial<HoverCardLabels> | undefined { return this._labels }
  set labels(value: Partial<HoverCardLabels> | undefined) { this._labels = value; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      upgradeProperties(this, ['labels'])
      this.root = createPart('span', 'hover-card')
      this.panel.setAttribute('popover', 'manual')
      this.root.append(this.trigger, this.panel)
      this.controller = new HoverCardController(this.root, () => this.readOptions())
      this.append(this.root)
    }
    this.stopAdopting?.()
    this.stopAdopting = adoptChildren(this, this.root, node => (slotOf(node) === 'content' ? this.panel : this.trigger).append(node))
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

  attributeChangedCallback() { this.controller?.sync() }

  private readOptions(): HoverCardOptions {
    return {
      open: this.hasAttribute('open') ? flagAttribute(this, 'open') : undefined,
      defaultOpen: flagAttribute(this, 'default-open'),
      placement: (this.getAttribute('placement') ?? undefined) as HoverCardPlacement | undefined,
      openDelay: numberAttribute(this, 'open-delay'),
      closeDelay: numberAttribute(this, 'close-delay'),
      disabled: flagAttribute(this, 'disabled'),
      label: this.getAttribute('label') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onOpenChange: open => { this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true })) },
    }
  }
}
