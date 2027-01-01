import {
  acceptsSelection,
  handleBottomNavKeyDown,
  resolveBottomNavValue,
  safeNavigationHref,
  type BottomNavItem,
  type BottomNavOptions,
  type BottomNavPosition,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/bottom-nav'

export type { BottomNavItem, BottomNavOptions, BottomNavPosition }

function parseItems(raw: string | null): BottomNavItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is BottomNavItem =>
        Boolean(entry && typeof entry === 'object' && typeof entry.value === 'string' && typeof entry.label === 'string'),
    )
  } catch {
    return []
  }
}

function createIcon(d: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  svg.appendChild(path)
  return svg
}

export class UmBottomNav extends HTMLElement {
  static observedAttributes = ['items', 'label', 'value', 'default-value', 'position']

  private _items: readonly BottomNavItem[] = []
  private _renderedItems: readonly BottomNavItem[] | undefined
  private _internalValue: string | undefined
  private _initialized = false
  private _nav: HTMLElement | undefined
  private _list: HTMLUListElement | undefined
  private _stopI18n: (() => void) | undefined
  private readonly _onKeyDown = (event: KeyboardEvent) => {
    if (this._nav) handleBottomNavKeyDown(event, this._nav)
  }

  get items(): readonly BottomNavItem[] {
    return this._items
  }

  set items(value: readonly BottomNavItem[]) {
    const next = Array.isArray(value) ? value : []
    if (next === this._items) return
    this._items = next
    this._renderedItems = undefined
    if (this.isConnected && this._nav) this._render()
  }

  get value(): string | undefined {
    return resolveBottomNavValue(this._items, this.getAttribute('value') ?? undefined, this._internalValue)
  }

  set value(next: string | undefined) {
    if (next === undefined) this.removeAttribute('value')
    else this.setAttribute('value', next)
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      this._internalValue = this.getAttribute('default-value') ?? undefined
      if (this._items.length === 0 && this.hasAttribute('items')) {
        this._items = parseItems(this.getAttribute('items'))
      }
    }
    if (!this._nav) {
      const nav = document.createElement('nav')
      nav.className = 'bottom-nav'
      const ul = document.createElement('ul')
      ul.className = 'bottom-nav-list'
      nav.appendChild(ul)
      this._nav = nav
      this._list = ul
      this.replaceChildren(nav)
    }
    this._nav.addEventListener('keydown', this._onKeyDown)
    this._render()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._nav?.removeEventListener('keydown', this._onKeyDown)
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'items') {
      this._items = parseItems(newValue)
      this._renderedItems = undefined
    }
    if (name === 'value' && newValue === null && oldValue !== null) this._internalValue = oldValue
    if (this.isConnected && this._nav) this._render()
  }

  private _syncActive() {
    const controlled = this.getAttribute('value') ?? undefined
    const active = resolveBottomNavValue(this._items, controlled, this._internalValue)
    for (const control of this._list!.querySelectorAll<HTMLElement>('.bottom-nav-item')) {
      const disabled = control.dataset.disabled === 'true'
      const isActive = !disabled && control.dataset.value === active
      if (isActive) {
        control.dataset.active = 'true'
        control.setAttribute('aria-current', 'page')
      } else {
        delete control.dataset.active
        control.removeAttribute('aria-current')
      }
    }
  }

  private _render() {
    const nav = this._nav!
    const list = this._list!
    nav.setAttribute('aria-label', this.getAttribute('label') || getElementI18n(this).t('navigation.bottom', 'Bottom navigation'))
    const position = this.getAttribute('position')
    if (position) nav.dataset.position = position
    else delete nav.dataset.position

    if (this._renderedItems === this._items && list.children.length === this._items.length) {
      this._syncActive()
      return
    }
    this._renderedItems = this._items

    const nodes: HTMLLIElement[] = []

    for (const item of this._items) {
      const li = document.createElement('li')
      li.className = 'bottom-nav-entry'
      const disabled = Boolean(item.disabled)
      const href = disabled ? undefined : safeNavigationHref(item.href)
      const isLink = item.href !== undefined

      const control = document.createElement(isLink ? 'a' : 'button')
      control.className = 'bottom-nav-item'
      control.dataset.value = item.value
      if (isLink) {
        const a = control as HTMLAnchorElement
        if (href) a.href = href
        if (disabled) {
          a.setAttribute('aria-disabled', 'true')
          a.dataset.disabled = 'true'
          a.tabIndex = -1
        }
      } else {
        const btn = control as HTMLButtonElement
        btn.type = 'button'
        if (disabled) {
          btn.disabled = true
          btn.setAttribute('aria-disabled', 'true')
          btn.dataset.disabled = 'true'
        }
      }

      const iconWrap = document.createElement('span')
      iconWrap.className = 'bottom-nav-icon-wrap'
      if (item.icon) iconWrap.appendChild(createIcon(item.icon))
      if (item.badge !== undefined && item.badge !== '') {
        const badge = document.createElement('span')
        badge.className = 'bottom-nav-badge'
        badge.setAttribute('aria-hidden', 'true')
        badge.textContent = String(item.badge)
        iconWrap.appendChild(badge)
        const sr = document.createElement('span')
        sr.className = 'bottom-nav-sr'
        sr.textContent = ` (${item.badgeLabel ?? String(item.badge)})`
        control.appendChild(sr)
      }

      const labelSpan = document.createElement('span')
      labelSpan.className = 'bottom-nav-label'
      labelSpan.textContent = item.label
      control.prepend(iconWrap, labelSpan)

      control.addEventListener('click', event => {
        if (!acceptsSelection(event, disabled)) return
        if (!this.hasAttribute('value')) {
          this._internalValue = item.value
          this._syncActive()
        }
        this.dispatchEvent(new CustomEvent('um-select', { detail: { value: item.value, item, originalEvent: event }, bubbles: true }))
      })

      li.appendChild(control)
      nodes.push(li)
    }

    list.replaceChildren(...nodes)
    this._syncActive()
  }
}
