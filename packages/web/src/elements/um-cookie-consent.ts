import { CookieConsentController } from '@umstack/core'
import type { CookieCategory, CookieConsentOptions, OverlayQueue } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/cookie-consent'

export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions } from '@umstack/core'

export class UmCookieConsent extends HTMLElement {
  static observedAttributes = [
    'open', 'default-open', 'modal', 'placement', 'title', 'description',
    'accept-all-label', 'reject-all-label', 'customize-label', 'save-label',
    'storage-key', 'queue', 'policy-href', 'policy-label', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: CookieConsentController | undefined
  private categoryList: readonly CookieCategory[] | undefined
  private prefValue: Readonly<Record<string, boolean>> | undefined
  private customQueue: OverlayQueue | undefined
  private stopI18n: (() => void) | undefined
  private saveHandler: CookieConsentOptions['onSave']

  /** Without it, the window opens until the person has decided. */
  get open(): boolean | undefined { return this.hasAttribute('open') ? this.getAttribute('open') !== 'false' : undefined }
  set open(value: boolean | undefined) {
    if (value === undefined) this.removeAttribute('open')
    else this.setAttribute('open', value ? '' : 'false')
  }
  get categories() { return this.categoryList }
  set categories(value: readonly CookieCategory[] | undefined) { this.categoryList = value ? [...value] : undefined; this.controller?.sync() }
  get value() { return this.prefValue }
  set value(v: Readonly<Record<string, boolean>> | undefined) { this.prefValue = v; this.controller?.sync() }
  get queue(): boolean | OverlayQueue { return this.customQueue ?? this.hasAttribute('queue') }
  set queue(value: boolean | OverlayQueue) {
    if (typeof value === 'boolean') { this.customQueue = undefined; this.toggleAttribute('queue', value) }
    else { this.customQueue = value; this.controller?.sync() }
  }
  get onSave() { return this.saveHandler }
  set onSave(fn: CookieConsentOptions['onSave']) { this.saveHandler = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.append(this.root)
      this.controller = new CookieConsentController(this.root, () => this.options())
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
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): CookieConsentOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const placement = attr('placement')
    return {
      i18n: getElementI18n(this),
      open: this.open,
      defaultOpen: this.hasAttribute('default-open') ? this.getAttribute('default-open') !== 'false' : undefined,
      modal: this.hasAttribute('modal'),
      placement: placement === 'center' ? 'center' : placement === 'bottom' ? 'bottom' : undefined,
      title: attr('title'),
      description: attr('description'),
      categories: this.categoryList,
      value: this.prefValue,
      acceptAllLabel: attr('accept-all-label'),
      rejectAllLabel: attr('reject-all-label'),
      customizeLabel: attr('customize-label'),
      saveLabel: attr('save-label'),
      storageKey: attr('storage-key'),
      queue: this.customQueue ?? (this.hasAttribute('queue') ? true : undefined),
      policyHref: attr('policy-href'),
      policyLabel: attr('policy-label'),
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        const accepted = this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true, cancelable: true }))
        if (accepted) this.open = open
      },
      onSave: (preferences, choice) => {
        this.dispatchEvent(new CustomEvent('um-save', { detail: { preferences, choice }, bubbles: true, composed: true }))
        this.saveHandler?.(preferences, choice)
      },
    }
  }
}
