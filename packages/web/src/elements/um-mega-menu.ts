import {
  acceptsSelection,
  MegaMenuController,
  megaMenuHasPanel,
  resolveMegaMenuHref,
  type MegaMenuColumn,
  type MegaMenuFeatured,
  type MegaMenuItem,
  type MegaMenuLink,
  type MegaMenuOptions,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/mega-menu'

export type { MegaMenuColumn, MegaMenuFeatured, MegaMenuItem, MegaMenuLink, MegaMenuOptions }

function parseItems(raw: string | null): MegaMenuItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function createChevron(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'mega-menu-chevron')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', 'M6 9l6 6 6-6')
  svg.appendChild(path)
  return svg
}

let nextId = 0

export class UmMegaMenu extends HTMLElement {
  static observedAttributes = ['items', 'label', 'open-value', 'default-open-value']

  private _items: readonly MegaMenuItem[] = []
  private readonly _id = `um-mega-menu-${++nextId}`
  private _renderedItems: readonly MegaMenuItem[] | undefined
  private _internalOpen: string | null = null
  private _initialized = false
  private _nav: HTMLElement | undefined
  private _bar: HTMLUListElement | undefined
  private _controller: MegaMenuController | undefined
  private _stopI18n: (() => void) | undefined

  get items(): readonly MegaMenuItem[] { return this._items }
  set items(value: readonly MegaMenuItem[]) {
    const next = Array.isArray(value) ? value : []
    if (next === this._items) return
    this._items = next
    this._renderedItems = undefined
    if (this.isConnected && this._nav) this._render()
  }

  private get _openValue(): string | null {
    if (this.hasAttribute('open-value')) {
      const val = this.getAttribute('open-value')
      return val === '' ? null : val
    }
    return this._internalOpen
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      const def = this.getAttribute('default-open-value')
      this._internalOpen = def && def !== '' ? def : null
      if (this._items.length === 0 && this.hasAttribute('items')) this._items = parseItems(this.getAttribute('items'))
    }
    if (!this._nav) {
      const nav = document.createElement('nav')
      nav.className = 'mega-menu'
      const ul = document.createElement('ul')
      ul.className = 'mega-menu-bar'
      nav.appendChild(ul)
      this._nav = nav
      this._bar = ul
      this.replaceChildren(nav)
    }
    this._controller?.disconnect()
    this._controller = new MegaMenuController({
      root: this._nav,
      getOpenValue: () => this._openValue,
      setOpenValue: next => this._setOpen(next),
    })
    this._controller.connect()
    this._render()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.disconnect()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'items') {
      this._items = parseItems(newValue)
      this._renderedItems = undefined
    }
    if (name === 'open-value' && newValue === null && oldValue !== null) {
      this._internalOpen = oldValue === '' ? null : oldValue
    }
    if (this.isConnected && this._nav) this._render()
  }

  private _setOpen(next: string | null) {
    if (this._openValue === next) return
    if (!this.hasAttribute('open-value')) {
      this._internalOpen = next
      this._syncOpen()
    }
    this.dispatchEvent(new CustomEvent('um-open-value-change', { detail: { value: next }, bubbles: true }))
  }

  private _follow(link: HTMLAnchorElement, href: string | undefined, disabled?: boolean) {
    link.addEventListener('click', event => {
      if (!acceptsSelection(event, disabled)) return
      this._setOpen(null)
      if (href) this.dispatchEvent(new CustomEvent('um-navigate', { detail: { href, originalEvent: event }, bubbles: true }))
    })
  }

  private _syncOpen() {
    if (!this._nav) return
    const openVal = this._openValue
    for (const btn of this._nav.querySelectorAll<HTMLButtonElement>('.mega-menu-trigger')) {
      btn.setAttribute('aria-expanded', String(btn.dataset.value === openVal))
    }
    for (const panel of this._nav.querySelectorAll<HTMLElement>('.mega-menu-panel')) {
      panel.hidden = panel.dataset.value !== openVal
    }
  }

  private _render() {
    const nav = this._nav!
    nav.setAttribute('aria-label', this.getAttribute('label') || getElementI18n(this).t('navigation.main', 'Main navigation'))
    if (this._renderedItems === this._items && this._bar!.children.length === this._items.length) {
      this._syncOpen()
      return
    }
    this._renderedItems = this._items

    const nodes = this._items.map(item => {
      const li = document.createElement('li')
      li.className = 'mega-menu-item'
      const disabled = Boolean(item.disabled)

      if (!megaMenuHasPanel(item)) {
        const a = document.createElement('a')
        a.className = 'mega-menu-top-link'
        a.dataset.value = item.value
        const href = resolveMegaMenuHref(item.href, disabled)
        if (href) a.href = href
        if (item.active) {
          a.dataset.active = 'true'
          a.setAttribute('aria-current', 'page')
        }
        if (disabled) {
          a.dataset.disabled = 'true'
          a.setAttribute('aria-disabled', 'true')
          a.tabIndex = -1
        }
        a.textContent = item.label
        this._follow(a, href, disabled)
        li.appendChild(a)
        return li
      }

      const panelId = `${this._id}-${item.value}`
      const trigger = document.createElement('button')
      trigger.type = 'button'
      trigger.className = 'mega-menu-trigger'
      trigger.dataset.value = item.value
      trigger.setAttribute('aria-controls', panelId)
      trigger.setAttribute('aria-expanded', 'false')
      if (item.active) trigger.dataset.active = 'true'
      if (disabled) {
        trigger.disabled = true
        trigger.dataset.disabled = 'true'
      }
      trigger.append(document.createTextNode(item.label), createChevron())
      trigger.addEventListener('click', () => {
        if (disabled) return
        this._setOpen(this._openValue === item.value ? null : item.value)
      })

      const panel = document.createElement('div')
      panel.id = panelId
      panel.className = 'mega-menu-panel'
      panel.dataset.value = item.value
      panel.hidden = true

      const grid = document.createElement('div')
      grid.className = 'mega-menu-grid'
      for (const col of item.columns ?? []) {
        const section = document.createElement('section')
        section.className = 'mega-menu-column'
        if (col.heading) {
          const h = document.createElement('p')
          h.className = 'mega-menu-column-heading'
          h.textContent = col.heading
          section.appendChild(h)
        }
        const ul = document.createElement('ul')
        ul.className = 'mega-menu-links'
        for (const link of col.links) {
          const linkLi = document.createElement('li')
          const a = document.createElement('a')
          a.className = 'mega-menu-link'
          const href = resolveMegaMenuHref(link.href, link.disabled)
          if (href) a.href = href
          if (link.disabled) {
            a.dataset.disabled = 'true'
            a.setAttribute('aria-disabled', 'true')
            a.tabIndex = -1
          }
          const titleRow = document.createElement('span')
          titleRow.className = 'mega-menu-link-title'
          titleRow.appendChild(document.createTextNode(link.label))
          if (link.badge) {
            const badge = document.createElement('span')
            badge.className = 'mega-menu-link-badge'
            badge.textContent = link.badge
            titleRow.appendChild(badge)
          }
          a.appendChild(titleRow)
          if (link.description) {
            const desc = document.createElement('span')
            desc.className = 'mega-menu-link-desc'
            desc.textContent = link.description
            a.appendChild(desc)
          }
          this._follow(a, href, link.disabled)
          linkLi.appendChild(a)
          ul.appendChild(linkLi)
        }
        section.appendChild(ul)
        grid.appendChild(section)
      }

      if (item.featured) {
        const featHref = resolveMegaMenuHref(item.featured.href)
        const feat = document.createElement('a')
        feat.className = 'mega-menu-featured'
        if (featHref) feat.href = featHref
        const title = document.createElement('span')
        title.className = 'mega-menu-featured-title'
        title.textContent = item.featured.title
        feat.appendChild(title)
        if (item.featured.description) {
          const desc = document.createElement('span')
          desc.className = 'mega-menu-featured-desc'
          desc.textContent = item.featured.description
          feat.appendChild(desc)
        }
        if (item.featured.cta) {
          const cta = document.createElement('span')
          cta.className = 'mega-menu-featured-cta'
          cta.textContent = item.featured.cta
          feat.appendChild(cta)
        }
        this._follow(feat, featHref)
        grid.appendChild(feat)
      }

      panel.appendChild(grid)

      if (item.footerLinks && item.footerLinks.length > 0) {
        const footer = document.createElement('div')
        footer.className = 'mega-menu-footer'
        for (const fl of item.footerLinks) {
          const href = resolveMegaMenuHref(fl.href, fl.disabled)
          const a = document.createElement('a')
          a.className = 'mega-menu-footer-link'
          if (href) a.href = href
          a.textContent = fl.label
          if (fl.disabled) {
            a.dataset.disabled = 'true'
            a.setAttribute('aria-disabled', 'true')
          }
          this._follow(a, href, fl.disabled)
          footer.appendChild(a)
        }
        panel.appendChild(footer)
      }

      li.append(trigger, panel)
      return li
    })

    this._bar!.replaceChildren(...nodes)
    this._syncOpen()
  }
}
