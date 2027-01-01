import { acceptsSelection } from './activation.js'
import { findScrollContainer, guardCoveredFocus } from './focus-clearance.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { createMediaQuery } from './media-query.js'
import { syncSidebarNavTitles } from './sidebar-nav.js'
import { tabbableElements } from './tab-stops.js'

export interface AppFrameLabels {
  skipToContent: string
  openMenu: string
  closeMenu: string
  collapseSidebar: string
  expandSidebar: string
  mobileNavigation: string
  sidebarNavigation: string
}

export interface AppFrameOptions {
  /** Accessible name for the frame container. */
  label?: string
  /** ID applied to `<main>` and targeted by the skip link. Defaults to "um-app-main". */
  mainId?: string
  /** Accessible name for the sidebar landmark. Defaults to labels.sidebarNavigation. */
  sidebarLabel?: string
  /** Controlled desktop sidebar collapsed (icon-rail) state. */
  sidebarCollapsed?: boolean
  /** Initial desktop sidebar collapsed state when uncontrolled. */
  defaultSidebarCollapsed?: boolean
  /** Shows the desktop sidebar collapse/expand button. */
  collapsible?: boolean
  /** Controlled mobile drawer menu open state. */
  mobileMenuOpen?: boolean
  /** Initial mobile drawer menu open state when uncontrolled. */
  defaultMobileMenuOpen?: boolean
  /** Override UI labels (e.g. for Ukrainian or other languages). */
  labels?: Partial<AppFrameLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  /** Set to false to omit the built-in skip-to-content link. Defaults to true. */
  skipLink?: boolean
  /** Called when the user toggles the desktop sidebar collapse button. */
  onSidebarCollapsedChange?: (collapsed: boolean) => void
  /** Called when the phone drawer menu opens or closes. */
  onMobileMenuOpenChange?: (open: boolean) => void
}

const appFrameLabels = /* @__PURE__ */ labelTable<AppFrameLabels>(({ t }) => ({
  skipToContent: t('appFrame.skipToContent', 'Skip to main content'),
  openMenu: t('appFrame.openMenu', 'Open navigation menu'),
  closeMenu: t('appFrame.closeMenu', 'Close navigation menu'),
  collapseSidebar: t('appFrame.collapseSidebar', 'Collapse sidebar'),
  expandSidebar: t('appFrame.expandSidebar', 'Expand sidebar'),
  mobileNavigation: t('appFrame.mobileNavigation', 'Navigation menu'),
  sidebarNavigation: t('appFrame.sidebarNavigation', 'Sidebar navigation'),
}))

/** The English texts. Pass `i18n` to the component for the language of the page. */
export const defaultAppFrameLabels: AppFrameLabels = /* @__PURE__ */ appFrameLabels()

export function resolveAppFrameLabels(labels?: Partial<AppFrameLabels>, i18n?: I18nContextValue): AppFrameLabels {
  return appFrameLabels(labels, i18n)
}

/** Below this width `app-frame.css` turns the side menu into a drawer. */
const phoneQuery = '(max-width: 768px)'

/**
 * Owns the phone menu of AppFrame (focus kept inside and given back, Escape, links that close it),
 * the skip link, the tooltips of a folded side menu, and keyboard focus kept clear of the sticky bars.
 */
export class AppFrameController {
  private readonly root: HTMLElement
  private readonly getMobileOpen: () => boolean
  private readonly requestMobileClose: () => void
  private readonly phone = createMediaQuery(phoneQuery, true)
  private abort: AbortController | undefined
  private cleanups: Array<() => void> = []
  /** Elements this controller made unreachable while the drawer covers them. */
  private readonly inert = new Set<Element>()
  private wasModal = false

  constructor(
    root: HTMLElement,
    getMobileOpen: () => boolean,
    requestMobileClose: () => void,
  ) {
    this.root = root
    this.getMobileOpen = getMobileOpen
    this.requestMobileClose = requestMobileClose
  }

  connect(): void {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    document.addEventListener('keydown', this.onKeyDown, { signal })
    this.root.addEventListener('click', this.onRootClick, { signal })
    let first = true
    this.cleanups = [
      this.phone.subscribe(isPhone => {
        if (first) return
        if (!isPhone && this.getMobileOpen()) this.requestMobileClose()
        this.sync()
      }),
      guardCoveredFocus(findScrollContainer(this.root), target => this.coveredBy(target)),
    ]
    first = false
    this.sync()
  }

  /** Apply the current state. Call after every render. */
  sync(): void {
    if (!this.abort) return
    const modal = this.getMobileOpen() && this.phone.getSnapshot()
    const collapsed = this.root.dataset.sidebarCollapsed === 'true'
    const sidebar = this.sidebar
    syncSidebarNavTitles(sidebar, collapsed && !modal)

    if (modal) {
      for (const child of this.root.children) {
        if (child.matches('.app-frame-sidebar, .app-frame-backdrop') || child.hasAttribute('inert')) continue
        child.setAttribute('inert', '')
        this.inert.add(child)
      }
      if (!this.wasModal) this.focusable()[0]?.focus()
    } else {
      this.releasePage()
      if (this.wasModal) {
        const active = document.activeElement
        if (!active || active === document.body || sidebar?.contains(active)) {
          this.root.querySelector<HTMLElement>('.app-frame-menu-toggle')?.focus()
        }
      }
    }
    this.wasModal = modal
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    for (const cleanup of this.cleanups) cleanup()
    this.cleanups = []
    this.releasePage()
    this.wasModal = false
  }

  private get sidebar(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>('.app-frame-sidebar')
  }

  private releasePage(): void {
    for (const element of this.inert) element.removeAttribute('inert')
    this.inert.clear()
  }

  /** Controls of the drawer, the close button first. The button that folds the side menu is not shown there. */
  private focusable(): HTMLElement[] {
    const { sidebar } = this
    const controls = sidebar ? tabbableElements(sidebar, control => !control.closest('.app-frame-sidebar-toggle')) : []
    const close = controls.findIndex(control => control.matches('.app-frame-drawer-close'))
    return close > 0 ? [...controls.splice(close, 1), ...controls] : controls
  }

  private coveredBy(target: HTMLElement) {
    if (target.closest('.app-frame-header, .app-frame-bottom, .app-frame-sidebar')) return undefined
    const header = this.root.querySelector<HTMLElement>(':scope > .app-frame-header')
    const bottom = this.root.querySelector<HTMLElement>(':scope > .app-frame-bottom')
    // A bar with `position: fixed` leaves its wrapper empty.
    const bar = bottom?.querySelector<HTMLElement>('.bottom-nav') ?? bottom
    return { header: header?.offsetHeight ?? 0, footer: bar?.offsetHeight ?? 0, margin: 8 }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.wasModal || event.defaultPrevented) return
    if (event.key === 'Escape') {
      event.preventDefault()
      this.requestMobileClose()
    } else if (event.key === 'Tab') {
      const controls = this.focusable()
      const from = event.shiftKey ? controls[0] : controls.at(-1)
      const active = document.activeElement
      if (active !== from && this.sidebar?.contains(active)) return
      event.preventDefault()
      ;(event.shiftKey ? controls.at(-1) : controls[0])?.focus()
    }
  }

  private readonly onRootClick = (event: MouseEvent): void => {
    const target = event.target as Element | null
    if (!target) return
    if (target.closest('.app-frame-skip')) {
      const main = this.root.querySelector<HTMLElement>(':scope > .app-frame-main')
      if (!main || event.defaultPrevented || !acceptsSelection(event)) return
      // Following the link would change the address, which an application with a hash router takes for a page.
      event.preventDefault()
      main.focus({ preventScroll: true })
      main.scrollIntoView?.({ block: 'start' })
      return
    }
    if (!this.getMobileOpen()) return
    if (target.closest('.app-frame-sidebar a[href]') && acceptsSelection(event)) this.requestMobileClose()
  }
}
