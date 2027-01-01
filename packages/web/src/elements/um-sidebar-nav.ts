import { sidebarNavToggleLabel, syncSidebarNavTitles } from '@umstack/core'
import '@umstack/core/css/sidebar-nav'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { SidebarNavGroupOptions, SidebarNavOptions } from '@umstack/core'

function createToggleIcon(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'um-mirror-rtl')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('aria-hidden', 'true')
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
  poly.setAttribute('points', '15 18 9 12 15 6')
  svg.appendChild(poly)
  return svg
}

export class UmSidebarNav extends HTMLElement {
  static observedAttributes = [
    'label', 'aria-label', 'aria-labelledby',
    'collapsible', 'collapsed', 'default-collapsed', 'collapse-label', 'expand-label',
  ]

  private nav: HTMLElement | undefined
  private toggleBtn: HTMLButtonElement | undefined
  private observer: MutationObserver | undefined
  private internalCollapsed = false
  private initialized = false
  private readonly onToggleClick = () => {
    const next = !this.resolvedCollapsed
    if (!this.hasAttribute('collapsed')) {
      this.internalCollapsed = next
      this.patch()
    }
    this.dispatchEvent(new CustomEvent('um-collapsed-change', { detail: { collapsed: next }, bubbles: true }))
  }

  private get resolvedCollapsed(): boolean {
    if (this.hasAttribute('collapsed')) {
      return this.getAttribute('collapsed') !== 'false'
    }
    return this.internalCollapsed
  }

  get collapsed(): boolean {
    return this.resolvedCollapsed
  }

  set collapsed(value: boolean) {
    if (value) this.setAttribute('collapsed', '')
    else this.removeAttribute('collapsed')
  }
  private stopI18n: (() => void) | undefined

  connectedCallback() {
    if (!this.initialized) {
      this.initialized = true
      this.internalCollapsed = this.hasAttribute('default-collapsed') && this.getAttribute('default-collapsed') !== 'false'
    }
    if (!this.nav) {
      this.nav = document.createElement('nav')
      this.nav.className = 'sidebar-nav'
      this.append(this.nav)
    } else if (this.nav.parentNode !== this) {
      this.append(this.nav)
    }
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => {
      this.adopt()
      if (this.nav) syncSidebarNavTitles(this.nav, this.resolvedCollapsed)
    })
    this.observer.observe(this, { childList: true })
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.patch())
    this.adopt()
    this.patch()
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.observer?.disconnect()
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'collapsed' && newValue === null && oldValue !== null) {
      this.internalCollapsed = oldValue !== 'false'
    }
    if (this.isConnected && this.nav) this.patch()
  }

  private adopt() {
    const nav = this.nav
    if (!nav) return
    for (const node of [...this.childNodes]) {
      if (node !== nav) nav.append(node)
    }
  }

  private patch() {
    const nav = this.nav!
    const labelledBy = this.getAttribute('aria-labelledby')
    const explicitLabel = this.getAttribute('label') ?? this.getAttribute('aria-label')
    if (labelledBy !== null) nav.setAttribute('aria-labelledby', labelledBy)
    else nav.removeAttribute('aria-labelledby')
    if (explicitLabel !== null) nav.setAttribute('aria-label', explicitLabel)
    else if (labelledBy === null) nav.setAttribute('aria-label', getElementI18n(this).t('sidebarNav.label', 'Navigation'))
    else nav.removeAttribute('aria-label')

    const collapsible = this.hasAttribute('collapsible')
    const collapsed = this.resolvedCollapsed

    if (collapsible) nav.dataset.collapsible = 'true'
    else delete nav.dataset.collapsible
    if (collapsed) nav.dataset.collapsed = 'true'
    else delete nav.dataset.collapsed

    if (collapsible) {
      if (!this.toggleBtn) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'sidebar-nav-toggle'
        btn.appendChild(createToggleIcon())
        btn.addEventListener('click', this.onToggleClick)
        this.toggleBtn = btn
      }
      if (this.toggleBtn.parentNode !== nav) nav.prepend(this.toggleBtn)
      this.toggleBtn.setAttribute('aria-expanded', String(!collapsed))
      this.toggleBtn.setAttribute(
        'aria-label',
        sidebarNavToggleLabel(collapsed, {
          collapseLabel: this.getAttribute('collapse-label') ?? undefined,
          expandLabel: this.getAttribute('expand-label') ?? undefined,
        }, getElementI18n(this)),
      )
    } else if (this.toggleBtn?.parentNode) {
      this.toggleBtn.remove()
    }

    syncSidebarNavTitles(nav, collapsed)
  }
}

export class UmSidebarNavGroup extends HTMLElement {
  static observedAttributes = ['title', 'default-open']

  private details: HTMLDetailsElement | undefined
  private readonly summary = document.createElement('summary')
  private readonly titleText = document.createTextNode('')
  private readonly items = document.createElement('div')
  private observer: MutationObserver | undefined

  get open(): boolean {
    return this.details ? this.details.open : this.hasAttribute('default-open')
  }

  set open(value: boolean) {
    if (this.details) this.details.open = value
  }

  connectedCallback() {
    if (!this.details) {
      this.details = document.createElement('details')
      this.details.className = 'sidebar-nav-group'
      this.summary.className = 'sidebar-nav-title'
      this.summary.append(this.titleText)
      this.items.className = 'sidebar-nav-items'
      this.details.append(this.summary, this.items)
      this.details.open = this.hasAttribute('default-open')
      this.append(this.details)
    } else if (this.details.parentNode !== this) {
      this.append(this.details)
    }
    this.observer?.disconnect()
    this.observer = new MutationObserver(() => this.adopt())
    this.observer.observe(this, { childList: true })
    this.adopt()
    this.patch()
  }

  disconnectedCallback() {
    this.observer?.disconnect()
  }

  attributeChangedCallback(name: string) {
    if (!this.isConnected || !this.details) return
    if (name === 'title') this.patch()
  }

  private adopt() {
    const details = this.details
    if (!details) return
    for (const node of [...this.childNodes]) {
      if (node !== details) this.items.append(node)
    }
  }

  private patch() {
    const title = this.getAttribute('title') ?? ''
    if (this.titleText.data !== title) this.titleText.data = title
  }
}
