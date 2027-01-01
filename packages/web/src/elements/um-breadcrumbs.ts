import {
  accessibilityAttributes,
  BreadcrumbsCollapseController,
  syncAriaAttributes,
} from '@umstack/core'
import '@umstack/core/css/breadcrumbs'
import { getElementI18n, observeElementI18n } from './um-locale.js'

function parseOptionalInt(value: string | null): number | undefined {
  if (value === null || value === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

export class UmBreadcrumbs extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes,
    'size', 'radius', 'color', 'underline', 'disabled',
    'max-items', 'items-before-collapse', 'items-after-collapse', 'expand-label', 'collapsed-menu-label',
  ]

  private _nav: HTMLElement | null = null
  private _el: HTMLOListElement | null = null
  private _collapse: BreadcrumbsCollapseController | null = null
  private _i18nUnsub: (() => void) | undefined

  connectedCallback() {
    if (!this._el) this._buildDom()
    else this._patch()
    this._i18nUnsub?.()
    this._i18nUnsub = observeElementI18n(this, () => this._patch())
    syncAriaAttributes(this, this._nav)
  }

  disconnectedCallback() {
    this._collapse?.disconnect()
    this._collapse = null
    this._i18nUnsub?.()
    this._i18nUnsub = undefined
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._el) return
    this._patch()
    syncAriaAttributes(this, this._nav)
  }

  private _buildDom() {
    const nav = document.createElement('nav')

    const ol = document.createElement('ol')
    ol.className = 'breadcrumbs'

    while (this.firstChild) ol.appendChild(this.firstChild)

    nav.appendChild(ol)
    this._nav = nav
    this._el = ol
    this.appendChild(nav)
    this._patch()
  }

  private _patch() {
    const ol = this._el!
    if (this._nav && !this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby')) {
      this._nav.setAttribute('aria-label', getElementI18n(this).t('breadcrumbs.label', 'Breadcrumb'))
    }

    const size = this.getAttribute('size')
    const radius = this.getAttribute('radius')
    const color = this.getAttribute('color')
    const underline = this.getAttribute('underline')
    const disabled = this.hasAttribute('disabled')

    if (size) { ol.dataset.size = size } else { delete ol.dataset.size }
    if (radius) { ol.dataset.radius = radius } else { delete ol.dataset.radius }
    if (color) { ol.dataset.color = color } else { delete ol.dataset.color }
    if (underline) { ol.dataset.underline = underline } else { delete ol.dataset.underline }
    if (disabled) { ol.dataset.disabled = 'true' } else { delete ol.dataset.disabled }
    for (const item of ol.querySelectorAll<UmBreadcrumbItem>('um-breadcrumb-item')) {
      if (item.closest('um-breadcrumbs') === this) item.syncGroup?.()
    }

    const maxItems = parseOptionalInt(this.getAttribute('max-items'))
    if (maxItems !== undefined) {
      const options = {
        maxItems,
        itemsBeforeCollapse: parseOptionalInt(this.getAttribute('items-before-collapse')),
        itemsAfterCollapse: parseOptionalInt(this.getAttribute('items-after-collapse')),
        expandLabel: this.getAttribute('expand-label') ?? undefined,
        collapsedMenuLabel: this.getAttribute('collapsed-menu-label') ?? undefined,
        i18n: getElementI18n(this),
      }
      if (!this._collapse) {
        this._collapse = new BreadcrumbsCollapseController(ol, options)
        this._collapse.connect()
      } else {
        this._collapse.update(options)
      }
    } else if (this._collapse) {
      this._collapse.disconnect()
      this._collapse = null
    }
  }
}

export class UmBreadcrumbItem extends HTMLElement {
  static observedAttributes = [
    'href', 'current', 'separator', 'disabled',
  ]

  private _content: Node[] | null = null
  private _li: HTMLLIElement | null = null
  private _inner: HTMLAnchorElement | HTMLSpanElement | null = null
  private _sep: HTMLSpanElement | null = null
  private _sepMode: string | null | undefined = undefined

  connectedCallback() {
    if (!this._li) this._buildDom()
    this._patch()
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._li) return
    this._patch()
  }

  /** @internal Re-render when the enclosing breadcrumbs host changes disabled state. */
  syncGroup() {
    if (this.isConnected && this._li) this._patch()
  }

  private _buildDom() {
    if (!this._content) {
      this._content = Array.from(this.childNodes).filter(
        (n) => !(n instanceof HTMLElement && n.tagName === 'LI'),
      )
    }
    const li = document.createElement('li')
    li.className = 'breadcrumb-item'
    // The host stands between the list and its `li`, so the host is the item for a screen reader.
    li.setAttribute('role', 'none')
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem')
    this._li = li
    this.replaceChildren(li)
  }

  private _patch() {
    const li = this._li!
    const href = this.getAttribute('href')
    const isCurrent = this.hasAttribute('current')
    const isDisabled = this.hasAttribute('disabled') || Boolean(this.closest('um-breadcrumbs')?.hasAttribute('disabled'))
    const separator = this.getAttribute('separator')

    if (isCurrent) {
      if (li.dataset.current !== '') li.dataset.current = ''
      this.setAttribute('aria-current', 'page')
    } else {
      if ('current' in li.dataset) delete li.dataset.current
      this.removeAttribute('aria-current')
    }
    if (isDisabled) {
      if (li.dataset.disabled !== 'true') li.dataset.disabled = 'true'
    } else if ('disabled' in li.dataset) {
      delete li.dataset.disabled
    }

    const wantLink = Boolean(href && !isCurrent)
    if (!this._inner || (this._inner.tagName === 'A') !== wantLink) {
      const next = document.createElement(wantLink ? 'a' : 'span')
      if (wantLink) next.className = 'breadcrumb-link'
      for (const child of this._content!) next.appendChild(child)
      if (this._inner) this._inner.replaceWith(next)
      else li.insertBefore(next, li.firstChild)
      this._inner = next
    }

    if (wantLink) {
      const a = this._inner as HTMLAnchorElement
      if (isDisabled) {
        if (a.hasAttribute('href')) a.removeAttribute('href')
        if (a.getAttribute('aria-disabled') !== 'true') a.setAttribute('aria-disabled', 'true')
        if (a.dataset.disabled !== 'true') a.dataset.disabled = 'true'
        if (a.tabIndex !== -1) a.tabIndex = -1
      } else {
        if (a.getAttribute('href') !== href) a.href = href!
        if (a.hasAttribute('aria-disabled')) a.removeAttribute('aria-disabled')
        if ('disabled' in a.dataset) delete a.dataset.disabled
        if (a.hasAttribute('tabindex')) a.removeAttribute('tabindex')
      }
    }

    if (!isCurrent) {
      if (!this._sep) {
        const sep = document.createElement('span')
        sep.className = 'breadcrumb-separator'
        sep.setAttribute('aria-hidden', 'true')
        this._sep = sep
      }
      const modeKey = separator ?? '\0svg'
      if (this._sepMode !== modeKey) {
        this._sepMode = modeKey
        if (separator) {
          this._sep.textContent = separator
        } else {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          svg.setAttribute('class', 'um-mirror-rtl')
          svg.setAttribute('viewBox', '0 0 24 24')
          svg.setAttribute('width', '1em')
          svg.setAttribute('height', '1em')
          svg.setAttribute('fill', 'none')
          svg.setAttribute('stroke', 'currentColor')
          svg.setAttribute('stroke-width', '2')
          const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
          polyline.setAttribute('points', '9 6 15 12 9 18')
          svg.appendChild(polyline)
          this._sep.replaceChildren(svg)
        }
      }
      if (this._sep.parentNode !== li) li.appendChild(this._sep)
    } else if (this._sep?.parentNode) {
      this._sep.remove()
    }
  }
}
