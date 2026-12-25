import '@umstack/core/css/auto-hide-header'
import {
  AutoHideHeaderController,
  type AutoHideScrollTarget,
} from '@umstack/core'

export type { AutoHideHeaderOptions, AutoHideScrollTarget } from '@umstack/core'

function parseNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

export class UmAutoHideHeader extends HTMLElement {
  static observedAttributes = ['threshold', 'delta', 'scroll-target', 'disabled', 'bordered', 'blurred']

  private _scrollTarget: AutoHideScrollTarget | undefined
  private header: HTMLElement | undefined
  private controller: AutoHideHeaderController | undefined
  private mutationObserver: MutationObserver | undefined

  get scrollTarget(): AutoHideScrollTarget | undefined {
    return this._scrollTarget
  }
  set scrollTarget(value: AutoHideScrollTarget | undefined) {
    this._scrollTarget = value
    if (this.isConnected) this.controller?.sync()
  }

  connectedCallback() {
    if (!this.header) {
      this.header = document.createElement('header')
      this.header.className = 'auto-hide-header'
      this.append(this.header)
    } else if (this.header.parentNode !== this) {
      this.append(this.header)
    }

    this.mutationObserver?.disconnect()
    this.mutationObserver = new MutationObserver(() => this.adopt())
    this.mutationObserver.observe(this, { childList: true })
    this.adopt()
    this.patch()

    this.controller?.disconnect()
    this.controller = new AutoHideHeaderController(() => ({
      threshold: parseNumberAttr(this.getAttribute('threshold')),
      delta: parseNumberAttr(this.getAttribute('delta')),
      scrollTarget: this._scrollTarget ?? (this.getAttribute('scroll-target') === 'nearest' ? 'nearest' : 'window'),
      disabled: this.hasAttribute('disabled'),
      bordered: this.hasAttribute('bordered'),
      blurred: this.hasAttribute('blurred'),
      onHiddenChange: hidden => {
        this.dispatchEvent(new CustomEvent('um-hidden-change', {
          bubbles: true,
          composed: true,
          detail: { hidden },
        }))
      },
    }))
    this.controller.connect(this.header)
  }

  disconnectedCallback() {
    this.mutationObserver?.disconnect()
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this.header) return
    this.patch()
    this.controller?.sync()
  }

  private adopt() {
    if (!this.header) return
    for (const node of [...this.childNodes]) {
      if (node !== this.header) this.header.append(node)
    }
  }

  private patch() {
    const header = this.header!
    if (this.hasAttribute('bordered')) header.dataset.bordered = ''
    else delete header.dataset.bordered
    if (this.hasAttribute('blurred')) header.dataset.blurred = ''
    else delete header.dataset.blurred
  }
}
