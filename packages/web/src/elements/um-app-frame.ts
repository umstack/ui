import { AppFrameController, resolveAppFrameLabels, type AppFrameLabels, type AppFrameOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/app-frame'

export type { AppFrameLabels, AppFrameOptions }

function createSvg(pathD: string, extraClass?: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  if (extraClass) svg.setAttribute('class', extraClass)
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', pathD)
  svg.appendChild(path)
  return svg
}

export class UmAppFrame extends HTMLElement {
  static observedAttributes = [
    'label', 'main-id', 'sidebar-label', 'collapsible',
    'sidebar-collapsed', 'default-sidebar-collapsed',
    'mobile-menu-open', 'default-mobile-menu-open', 'skip-link',
  ]

  private _labels: Partial<AppFrameLabels> | undefined
  private _root: HTMLDivElement | undefined
  private _skip: HTMLAnchorElement | undefined
  private _header: HTMLElement | undefined
  private _menuToggle: HTMLButtonElement | undefined
  private _headerContent: HTMLDivElement | undefined
  private _backdrop: HTMLButtonElement | undefined
  private _sidebar: HTMLElement | undefined
  private _sidebarBar: HTMLDivElement | undefined
  private _collapseToggle: HTMLButtonElement | undefined
  private _drawerClose: HTMLButtonElement | undefined
  private _sidebarContent: HTMLDivElement | undefined
  private _main: HTMLElement | undefined
  private _aside: HTMLDivElement | undefined
  private _bottom: HTMLDivElement | undefined
  private _controller: AppFrameController | undefined
  private _observer: MutationObserver | undefined
  private _stopI18n: (() => void) | undefined
  private _initialized = false
  private _internalCollapsed = false
  private _internalMobileOpen = false

  get labels(): Partial<AppFrameLabels> | undefined {
    return this._labels
  }

  set labels(value: Partial<AppFrameLabels> | undefined) {
    this._labels = value
    if (this.isConnected && this._root) this._patch()
  }

  get sidebarCollapsed(): boolean {
    if (this.hasAttribute('sidebar-collapsed')) {
      return this.getAttribute('sidebar-collapsed') !== 'false'
    }
    return this._internalCollapsed
  }

  set sidebarCollapsed(value: boolean) {
    this.setAttribute('sidebar-collapsed', String(value))
  }

  get mobileMenuOpen(): boolean {
    if (this.hasAttribute('mobile-menu-open')) {
      return this.getAttribute('mobile-menu-open') !== 'false'
    }
    return this._internalMobileOpen
  }

  set mobileMenuOpen(value: boolean) {
    this.setAttribute('mobile-menu-open', String(value))
  }

  connectedCallback() {
    if (!this._initialized) {
      this._initialized = true
      this._internalCollapsed = this.hasAttribute('default-sidebar-collapsed')
        && this.getAttribute('default-sidebar-collapsed') !== 'false'
      this._internalMobileOpen = this.hasAttribute('default-mobile-menu-open')
        && this.getAttribute('default-mobile-menu-open') !== 'false'
    }
    if (!this._root) this._buildDom()
    this._adoptSlots()
    this._patch()
    this._observer?.disconnect()
    this._observer = new MutationObserver(() => {
      this._adoptSlots()
      this._patch()
      this._controller?.sync()
    })
    this._observer.observe(this, { childList: true })
    this._controller?.disconnect()
    this._controller = new AppFrameController(
      this._root!,
      () => this.mobileMenuOpen,
      () => this._setMobileOpen(false),
    )
    this._controller.connect()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._patch())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._observer?.disconnect()
    this._observer = undefined
    this._controller?.disconnect()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (name === 'sidebar-collapsed' && newValue === null && oldValue !== null) {
      this._internalCollapsed = oldValue !== 'false'
    }
    if (name === 'mobile-menu-open' && newValue === null && oldValue !== null) {
      this._internalMobileOpen = oldValue !== 'false'
    }
    if (this.isConnected && this._root) {
      this._patch()
      this._controller?.sync()
    }
  }

  private _setSidebarCollapsed(next: boolean) {
    if (!this.hasAttribute('sidebar-collapsed')) {
      this._internalCollapsed = next
      this._patch()
      this._controller?.sync()
    }
    this.dispatchEvent(new CustomEvent('um-sidebar-collapsed-change', { detail: { collapsed: next }, bubbles: true }))
  }

  private _setMobileOpen(next: boolean) {
    if (!this.hasAttribute('mobile-menu-open')) {
      this._internalMobileOpen = next
      this._patch()
      this._controller?.sync()
    }
    this.dispatchEvent(new CustomEvent('um-mobile-menu-open-change', { detail: { open: next }, bubbles: true }))
  }

  private _buildDom() {
    const root = document.createElement('div')
    root.className = 'app-frame'

    const skip = document.createElement('a')
    skip.className = 'app-frame-skip'

    const header = document.createElement('header')
    header.className = 'app-frame-header'

    const menuToggle = document.createElement('button')
    menuToggle.type = 'button'
    menuToggle.className = 'app-frame-menu-toggle'
    menuToggle.appendChild(createSvg('M4 6h16M4 12h16M4 18h16'))
    menuToggle.addEventListener('click', () => this._setMobileOpen(!this.mobileMenuOpen))

    const headerContent = document.createElement('div')
    headerContent.className = 'app-frame-header-content'
    header.append(menuToggle, headerContent)

    const backdrop = document.createElement('button')
    backdrop.type = 'button'
    backdrop.className = 'app-frame-backdrop'
    backdrop.tabIndex = -1
    backdrop.addEventListener('click', () => this._setMobileOpen(false))

    const sidebar = document.createElement('aside')
    sidebar.className = 'app-frame-sidebar'

    const sidebarBar = document.createElement('div')
    sidebarBar.className = 'app-frame-sidebar-bar'

    const collapseToggle = document.createElement('button')
    collapseToggle.type = 'button'
    collapseToggle.className = 'app-frame-sidebar-toggle'
    collapseToggle.appendChild(createSvg('M15 18l-6-6 6-6', 'um-mirror-rtl'))
    collapseToggle.addEventListener('click', () => this._setSidebarCollapsed(!this.sidebarCollapsed))

    const drawerClose = document.createElement('button')
    drawerClose.type = 'button'
    drawerClose.className = 'app-frame-drawer-close'
    drawerClose.appendChild(createSvg('M18 6L6 18M6 6l12 12'))
    drawerClose.addEventListener('click', () => this._setMobileOpen(false))

    sidebarBar.append(collapseToggle, drawerClose)
    const sidebarContent = document.createElement('div')
    sidebarContent.className = 'app-frame-sidebar-content'
    sidebar.append(sidebarBar, sidebarContent)

    const main = document.createElement('main')
    main.className = 'app-frame-main'
    main.tabIndex = -1

    const aside = document.createElement('div')
    aside.className = 'app-frame-aside'

    const bottom = document.createElement('div')
    bottom.className = 'app-frame-bottom'

    root.append(skip, header, backdrop, sidebar, main, aside, bottom)
    this._root = root
    this._skip = skip
    this._header = header
    this._menuToggle = menuToggle
    this._headerContent = headerContent
    this._backdrop = backdrop
    this._sidebar = sidebar
    this._sidebarBar = sidebarBar
    this._collapseToggle = collapseToggle
    this._drawerClose = drawerClose
    this._sidebarContent = sidebarContent
    this._main = main
    this._aside = aside
    this._bottom = bottom
    this.append(root)
  }

  private _adoptSlots() {
    for (const node of [...this.childNodes]) {
      if (node === this._root) continue
      const slot = node instanceof HTMLElement ? node.getAttribute('slot') : null
      if (slot === 'header') this._headerContent!.append(node)
      else if (slot === 'sidebar') this._sidebarContent!.append(node)
      else if (slot === 'aside') this._aside!.append(node)
      else if (slot === 'bottom' || slot === 'mobile-nav') this._bottom!.append(node)
      else this._main!.append(node)
    }
  }

  private _patch() {
    const labels = resolveAppFrameLabels(this._labels, getElementI18n(this))
    const mainId = this.getAttribute('main-id') || 'um-app-main'
    const collapsed = this.sidebarCollapsed
    const mobileOpen = this.mobileMenuOpen
    const collapsible = this.hasAttribute('collapsible')
    const showSkip = this.getAttribute('skip-link') !== 'false'
    const hasSidebar = this._sidebarContent!.childNodes.length > 0
    const hasAside = this._aside!.childNodes.length > 0
    const hasBottom = this._bottom!.childNodes.length > 0
    const hasHeader = this._headerContent!.childNodes.length > 0 || hasSidebar

    const root = this._root!
    const label = this.getAttribute('label')
    if (label) {
      root.setAttribute('role', 'group')
      root.setAttribute('aria-label', label)
    } else {
      root.removeAttribute('role')
      root.removeAttribute('aria-label')
    }

    if (collapsed) root.dataset.sidebarCollapsed = 'true'
    else delete root.dataset.sidebarCollapsed
    if (mobileOpen) root.dataset.mobileOpen = 'true'
    else delete root.dataset.mobileOpen
    if (!hasSidebar) root.dataset.noSidebar = 'true'
    else delete root.dataset.noSidebar

    this._skip!.hidden = !showSkip
    this._skip!.href = `#${mainId}`
    this._skip!.textContent = labels.skipToContent

    this._main!.id = mainId
    this._header!.hidden = !hasHeader
    this._menuToggle!.hidden = !hasSidebar
    this._menuToggle!.setAttribute('aria-expanded', String(mobileOpen))
    this._menuToggle!.setAttribute('aria-label', mobileOpen ? labels.closeMenu : labels.openMenu)

    this._backdrop!.hidden = !hasSidebar
    this._backdrop!.setAttribute('aria-label', labels.closeMenu)
    this._sidebar!.hidden = !hasSidebar
    this._sidebar!.setAttribute('aria-label', this.getAttribute('sidebar-label') || labels.sidebarNavigation)

    this._collapseToggle!.hidden = !collapsible
    this._collapseToggle!.setAttribute('aria-expanded', String(!collapsed))
    this._collapseToggle!.setAttribute('aria-label', collapsed ? labels.expandSidebar : labels.collapseSidebar)
    this._drawerClose!.setAttribute('aria-label', labels.closeMenu)
    this._sidebarBar!.hidden = !collapsible && !mobileOpen

    this._aside!.hidden = !hasAside
    this._bottom!.hidden = !hasBottom
  }
}
