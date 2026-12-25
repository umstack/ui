import '@umstack/core/css/spinner'
import { setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export class UmSpinner extends HTMLElement {
  static observedAttributes = ['variant', 'color', 'size', 'label', 'disable-animation']

  private _el: HTMLDivElement | null = null
  private _items: HTMLSpanElement[] = []
  private _itemsVariant: string | null = null
  private _labelEl: HTMLSpanElement | null = null
  private _i18nUnsub: (() => void) | undefined

  connectedCallback() {
    if (!this._el) this._buildDom()
    this._i18nUnsub?.()
    this._i18nUnsub = observeElementI18n(this, () => this._patch())
    this._patch()
  }

  disconnectedCallback() {
    this._i18nUnsub?.()
    this._i18nUnsub = undefined
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    const el = document.createElement('div')
    el.className = 'spinner'
    el.setAttribute('role', 'status')
    this._el = el
    this.replaceChildren(el)
  }

  private _patch() {
    const el = this._el!
    const variant = this.getAttribute('variant') || null
    const color = this.getAttribute('color') || null
    const size = this.getAttribute('size') || null
    const label = this.getAttribute('label')

    setData(el, 'variant', variant && variant !== 'default' ? variant : null)
    setData(el, 'color', color)
    setData(el, 'size', size)
    setData(el, 'disableAnimation', this.hasAttribute('disable-animation') ? '' : null)

    const ariaLabel = label || getElementI18n(this).t('spinner.label', 'Loading')
    if (el.getAttribute('aria-label') !== ariaLabel) el.setAttribute('aria-label', ariaLabel)

    const itemKind = variant === 'wave' || variant === 'dots' ? variant : null
    if (itemKind !== this._itemsVariant) {
      this._itemsVariant = itemKind
      if (itemKind) {
        const childClass = itemKind === 'wave' ? 'spinner-wave-bar' : 'spinner-dot'
        if (this._items.length === 0) {
          for (let i = 0; i < 3; i++) {
            const span = document.createElement('span')
            span.className = childClass
            this._items.push(span)
          }
        } else {
          for (const span of this._items) span.className = childClass
        }
        const before = this._labelEl?.parentNode === el ? this._labelEl : null
        for (const span of this._items) {
          if (span.parentNode !== el) el.insertBefore(span, before)
        }
      } else {
        for (const span of this._items) span.remove()
      }
    }

    if (label) {
      if (!this._labelEl) {
        this._labelEl = document.createElement('span')
        this._labelEl.className = 'spinner-label'
      }
      if (this._labelEl.textContent !== label) this._labelEl.textContent = label
      if (this._labelEl.parentNode !== el) el.appendChild(this._labelEl)
    } else if (this._labelEl?.parentNode) {
      this._labelEl.remove()
    }
  }
}
