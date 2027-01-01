import {
  acceptsSelection,
  normalizePageHeaderLevel,
  resolvePageHeaderActiveTab,
  resolvePageHeaderBreadcrumbs,
  resolvePageHeaderTabs,
  safeNavigationHref,
  type PageHeaderBreadcrumb,
  type PageHeaderHeadingLevel,
  type PageHeaderOptions,
  type PageHeaderTab,
  type PageHeaderVariant,
} from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/page-header'

export type {
  PageHeaderBreadcrumb,
  PageHeaderHeadingLevel,
  PageHeaderOptions,
  PageHeaderTab,
  PageHeaderVariant,
}

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export class UmPageHeader extends HTMLElement {
  static observedAttributes = [
    'title', 'subtitle', 'heading-level', 'back-href', 'back-label',
    'breadcrumbs', 'breadcrumbs-label', 'tabs', 'tabs-label',
    'active-tab', 'default-active-tab', 'variant', 'sticky',
  ]

  private _breadcrumbs: readonly PageHeaderBreadcrumb[] = []
  private _tabs: readonly PageHeaderTab[] = []
  private _renderedTabs: readonly PageHeaderTab[] | undefined
  private _renderedTop: string | undefined
  private _internalTab: string | undefined
  private _initialized = false
  private _header: HTMLElement | undefined
  private _top: HTMLDivElement | undefined
  private _headingWrap: HTMLDivElement | undefined
  private _badgeSlot: HTMLDivElement | undefined
  private _actionsSlot: HTMLDivElement | undefined
  private _tabsSlot: HTMLElement | undefined
  private _extraSlot: HTMLDivElement | undefined
  private _observer: MutationObserver | undefined
  private _stopI18n: (() => void) | undefined

  get breadcrumbs(): readonly PageHeaderBreadcrumb[] {
    return this._breadcrumbs
  }

  set breadcrumbs(value: readonly PageHeaderBreadcrumb[]) {
    this._breadcrumbs = Array.isArray(value) ? value : []
    if (this.isConnected && this._header) this._render()
  }

  get tabs(): readonly PageHeaderTab[] {
    return this._tabs
  }

  set tabs(value: readonly PageHeaderTab[]) {
    const next = Array.isArray(value) ? value : []
    if (next === this._tabs) return
    this._tabs = next
    this._renderedTabs = undefined
    if (this.isConnected && this._header) this._render()
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      this._internalTab = this.getAttribute('default-active-tab') ?? undefined
      if (this._breadcrumbs.length === 0 && this.hasAttribute('breadcrumbs')) {
        this._breadcrumbs = parseJsonArray<PageHeaderBreadcrumb>(this.getAttribute('breadcrumbs'))
      }
      if (this._tabs.length === 0 && this.hasAttribute('tabs')) {
        this._tabs = parseJsonArray<PageHeaderTab>(this.getAttribute('tabs'))
      }
    }
    if (!this._header) this._buildDom()
    this._adoptSlots()
    this._render()
    this._observer?.disconnect()
    this._observer = new MutationObserver(() => this._adoptSlots())
    this._observer.observe(this, { childList: true })
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._observer?.disconnect()
    this._observer = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'breadcrumbs') this._breadcrumbs = parseJsonArray<PageHeaderBreadcrumb>(newValue)
    if (name === 'tabs') {
      this._tabs = parseJsonArray<PageHeaderTab>(newValue)
      this._renderedTabs = undefined
    }
    if (name === 'active-tab' && newValue === null && oldValue !== null) this._internalTab = oldValue
    if (this.isConnected && this._header) this._render()
  }

  private _syncActiveTab() {
    const controlledTab = this.getAttribute('active-tab') ?? undefined
    const activeTab = resolvePageHeaderActiveTab(this._tabs, controlledTab, this._internalTab)
    for (const control of this._tabsSlot!.querySelectorAll<HTMLElement>('.page-header-tab')) {
      const disabled = control.dataset.disabled === 'true'
      const isActive = !disabled && control.dataset.value === activeTab
      if (isActive) {
        control.dataset.active = 'true'
        control.setAttribute('aria-current', 'page')
      } else {
        delete control.dataset.active
        control.removeAttribute('aria-current')
      }
    }
  }

  private _buildDom() {
    const header = document.createElement('header')
    header.className = 'page-header'

    const top = document.createElement('div')
    top.className = 'page-header-top'

    const row = document.createElement('div')
    row.className = 'page-header-row'

    const headingWrap = document.createElement('div')
    headingWrap.className = 'page-header-heading'

    const badgeSlot = document.createElement('div')
    badgeSlot.className = 'page-header-badge'

    const actionsSlot = document.createElement('div')
    actionsSlot.className = 'page-header-actions'

    row.append(headingWrap, actionsSlot)

    const tabsNav = document.createElement('nav')
    tabsNav.className = 'page-header-tabs-nav'

    const extraSlot = document.createElement('div')
    extraSlot.className = 'page-header-extra'

    header.append(top, row, extraSlot, tabsNav)
    this._header = header
    this._top = top
    this._headingWrap = headingWrap
    this._badgeSlot = badgeSlot
    this._actionsSlot = actionsSlot
    this._tabsSlot = tabsNav
    this._extraSlot = extraSlot
    this.append(header)
  }

  private _adoptSlots() {
    for (const node of [...this.childNodes]) {
      if (node === this._header) continue
      const slot = node instanceof HTMLElement ? node.getAttribute('slot') : null
      if (slot === 'actions') this._actionsSlot!.append(node)
      else if (slot === 'badge') this._badgeSlot!.append(node)
      else this._extraSlot!.append(node)
    }
    this._badgeSlot!.hidden = this._badgeSlot!.childNodes.length === 0
    this._actionsSlot!.hidden = this._actionsSlot!.childNodes.length === 0
    this._extraSlot!.hidden = this._extraSlot!.childNodes.length === 0
  }

  /** Back link and breadcrumbs: rebuilt only when they change, so a new title does not take focus from a link here. */
  private _renderTop() {
    const backHref = safeNavigationHref(this.getAttribute('back-href') ?? undefined)
    const i18n = getElementI18n(this)
    const backLabel = this.getAttribute('back-label') || i18n.t('navigation.back', 'Back')
    const crumbsLabel = this.getAttribute('breadcrumbs-label') || i18n.t('breadcrumbs.label', 'Breadcrumb')
    const crumbs = resolvePageHeaderBreadcrumbs(this._breadcrumbs)
    const key = JSON.stringify([backHref, backLabel, crumbsLabel, crumbs])
    if (key === this._renderedTop) return
    this._renderedTop = key

    const topNodes: HTMLElement[] = []
    if (backHref) {
      const back = document.createElement('a')
      back.className = 'page-header-back'
      back.href = backHref
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('class', 'um-mirror-rtl')
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.setAttribute('fill', 'none')
      svg.setAttribute('stroke', 'currentColor')
      svg.setAttribute('stroke-width', '2')
      svg.setAttribute('aria-hidden', 'true')
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', 'M19 12H5M12 19l-7-7 7-7')
      svg.appendChild(path)
      back.append(svg, document.createTextNode(backLabel))
      topNodes.push(back)
    }

    if (crumbs.length > 0) {
      const nav = document.createElement('nav')
      nav.setAttribute('aria-label', crumbsLabel)
      const ol = document.createElement('ol')
      ol.className = 'page-header-breadcrumbs'
      crumbs.forEach(crumb => {
        const li = document.createElement('li')
        li.className = 'page-header-crumb'
        if (crumb.current) {
          li.dataset.current = 'true'
          li.setAttribute('aria-current', 'page')
        }
        if (crumb.href) {
          const a = document.createElement('a')
          a.className = 'page-header-crumb-link'
          a.href = crumb.href
          a.textContent = crumb.label
          li.appendChild(a)
        } else {
          const span = document.createElement('span')
          span.textContent = crumb.label
          li.appendChild(span)
        }
        if (!crumb.current) {
          const sep = document.createElement('span')
          sep.className = 'page-header-crumb-sep'
          sep.setAttribute('aria-hidden', 'true')
          sep.textContent = '/'
          li.appendChild(sep)
        }
        ol.appendChild(li)
      })
      nav.appendChild(ol)
      topNodes.push(nav)
    }
    this._top!.replaceChildren(...topNodes)
    this._top!.hidden = topNodes.length === 0
  }

  private _render() {
    const header = this._header!
    const variant = this.getAttribute('variant') || 'bordered'
    header.dataset.variant = variant
    if (this.hasAttribute('sticky') && this.getAttribute('sticky') !== 'false') header.dataset.sticky = 'true'
    else delete header.dataset.sticky

    this._renderTop()

    // Heading + subtitle
    const level = normalizePageHeaderLevel(Number(this.getAttribute('heading-level') || 1))
    const titleRow = document.createElement('div')
    titleRow.className = 'page-header-title-row'
    const h = document.createElement(`h${level}`)
    h.className = 'page-header-title'
    h.textContent = this.getAttribute('title') || ''
    titleRow.append(h, this._badgeSlot!)

    const headingNodes: HTMLElement[] = [titleRow]
    const subtitle = this.getAttribute('subtitle')
    if (subtitle) {
      const p = document.createElement('p')
      p.className = 'page-header-subtitle'
      p.textContent = subtitle
      headingNodes.push(p)
    }
    this._headingWrap!.replaceChildren(...headingNodes)

    // Tabs
    const controlledTab = this.getAttribute('active-tab') ?? undefined
    const activeTab = resolvePageHeaderActiveTab(this._tabs, controlledTab, this._internalTab)
    const tabViews = resolvePageHeaderTabs(this._tabs, activeTab)
    header.dataset.hasTabs = tabViews.length > 0 ? 'true' : 'false'

    if (tabViews.length > 0) {
      this._tabsSlot!.hidden = false
      this._tabsSlot!.setAttribute('aria-label', this.getAttribute('tabs-label') || getElementI18n(this).t('navigation.pageSections', 'Page sections'))
      if (this._renderedTabs === this._tabs && this._tabsSlot!.querySelectorAll('.page-header-tab').length === tabViews.length) {
        this._syncActiveTab()
        return
      }
      this._renderedTabs = this._tabs
      const ul = document.createElement('ul')
      ul.className = 'page-header-tabs'
      for (const view of tabViews) {
        const li = document.createElement('li')
        const isLink = view.tab.href !== undefined
        const control = document.createElement(isLink ? 'a' : 'button')
        control.className = 'page-header-tab'
        control.dataset.value = view.tab.value
        if (isLink) {
          const a = control as HTMLAnchorElement
          if (view.href) a.href = view.href
          if (view.disabled) {
            a.setAttribute('aria-disabled', 'true')
            a.dataset.disabled = 'true'
            a.tabIndex = -1
          }
        } else {
          const btn = control as HTMLButtonElement
          btn.type = 'button'
          if (view.disabled) {
            btn.disabled = true
            btn.setAttribute('aria-disabled', 'true')
            btn.dataset.disabled = 'true'
          }
        }
        control.appendChild(document.createTextNode(view.tab.label))
        if (view.tab.badge !== undefined && view.tab.badge !== '') {
          const badge = document.createElement('span')
          badge.className = 'page-header-tab-badge'
          badge.textContent = String(view.tab.badge)
          control.appendChild(badge)
        }
        control.addEventListener('click', event => {
          if (!acceptsSelection(event, view.disabled)) return
          if (!this.hasAttribute('active-tab')) {
            this._internalTab = view.tab.value
            this._syncActiveTab()
          }
          this.dispatchEvent(new CustomEvent('um-tab-select', {
            detail: { value: view.tab.value, tab: view.tab, originalEvent: event },
            bubbles: true,
          }))
        })
        li.appendChild(control)
        ul.appendChild(li)
      }
      this._tabsSlot!.replaceChildren(ul)
      this._syncActiveTab()
    } else {
      this._renderedTabs = undefined
      this._tabsSlot!.hidden = true
      this._tabsSlot!.replaceChildren()
    }
  }
}
