import { syncSidebarNavTitles } from './sidebar-nav.js'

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
  /** Set to false to omit the built-in skip-to-content link. Defaults to true. */
  skipLink?: boolean
  /** Called when the user toggles the desktop sidebar collapse button. */
  onSidebarCollapsedChange?: (collapsed: boolean) => void
  /** Called when the phone drawer menu opens or closes. */
  onMobileMenuOpenChange?: (open: boolean) => void
}

export const defaultAppFrameLabels: AppFrameLabels = {
  skipToContent: 'Skip to main content',
  openMenu: 'Open navigation menu',
  closeMenu: 'Close navigation menu',
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  mobileNavigation: 'Navigation menu',
  sidebarNavigation: 'Sidebar navigation',
}

export function resolveAppFrameLabels(labels?: Partial<AppFrameLabels>): AppFrameLabels {
  return { ...defaultAppFrameLabels, ...labels }
}

/**
 * Manages focus, Escape dismissal, auto-close on mobile link activation, and icon-rail
 * tooltip synchronization for AppFrame across every adapter.
 */
export class AppFrameController {
  private readonly root: HTMLElement
  private readonly getMobileOpen: () => boolean
  private readonly requestMobileClose: () => void
  private abort: AbortController | undefined
  private wasMobileOpen = false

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
    this.sync()
  }

  sync(): void {
    const mobileOpen = this.getMobileOpen()
    const collapsed = this.root.dataset.sidebarCollapsed === 'true'
    const sidebar = this.root.querySelector<HTMLElement>('.app-frame-sidebar')
    syncSidebarNavTitles(sidebar, collapsed && !mobileOpen)

    if (mobileOpen && !this.wasMobileOpen) {
      const closeBtn = sidebar?.querySelector<HTMLElement>('.app-frame-drawer-close')
      const firstFocusable = sidebar?.querySelector<HTMLElement>('a[href], button:not(:disabled), [tabindex="0"]')
      ;(closeBtn ?? firstFocusable)?.focus()
    } else if (!mobileOpen && this.wasMobileOpen) {
      const active = document.activeElement
      if (!active || active === document.body || sidebar?.contains(active)) {
        this.root.querySelector<HTMLElement>('.app-frame-menu-toggle')?.focus()
      }
    }
    this.wasMobileOpen = mobileOpen
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.wasMobileOpen = false
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.getMobileOpen()) {
      event.preventDefault()
      this.requestMobileClose()
    }
  }

  private readonly onRootClick = (event: MouseEvent): void => {
    if (!this.getMobileOpen()) return
    const target = event.target as Element | null
    if (!target) return
    if (target.closest('.app-frame-backdrop')) {
      this.requestMobileClose()
      return
    }
    const sidebar = this.root.querySelector<HTMLElement>('.app-frame-sidebar')
    if (sidebar && target.closest('a[href]') && sidebar.contains(target)) {
      this.requestMobileClose()
    }
  }
}
