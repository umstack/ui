import '@umstack/core/css/spinner'

export class UmSpinner extends HTMLElement {
  static observedAttributes = ['variant', 'color', 'size', 'label', 'disable-animation']

  private _el: HTMLDivElement | null = null
  private _items: HTMLSpanElement[] = []
  private _itemsVariant: string | null = null
  private _labelEl: HTMLSpanElement | null = null

  connectedCallback() {
    if (!this._el) this._buildDom()
    this._patch()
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
    const variant = this.getAttribute('variant')
    const color = this.getAttribute('color')
    const size = this.getAttribute('size')
    const label = this.getAttribute('label')

    setData(el, 'variant', variant && variant !== 'default' ? variant : null)
    setData(el, 'color', color)
    setData(el, 'size', size)
    setData(el, 'disableAnimation', this.hasAttribute('disable-animation') ? '' : null)

    const ariaLabel = label || 'Loading'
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

function setData(el: HTMLElement, name: string, value: string | null) {
  if (value == null) {
    if (name in el.dataset) delete el.dataset[name]
  } else if (el.dataset[name] !== value) {
    el.dataset[name] = value
  }
}
