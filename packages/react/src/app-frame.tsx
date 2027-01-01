import '@umstack/core/css/app-frame'
import {
  AppFrameController,
  cls,
  resolveAppFrameLabels,
  type AppFrameLabels,
  type AppFrameOptions,
} from '@umstack/core'
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { AppFrameLabels, AppFrameOptions }

export interface AppFrameProps extends AppFrameOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  header?: ReactNode
  sidebar?: ReactNode
  aside?: ReactNode
  bottomNav?: ReactNode
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function AppFrame({
  label,
  mainId = 'um-app-main',
  sidebarLabel,
  sidebarCollapsed,
  defaultSidebarCollapsed = false,
  collapsible = false,
  mobileMenuOpen,
  defaultMobileMenuOpen = false,
  labels,
  i18n,
  skipLink = true,
  onSidebarCollapsedChange,
  onMobileMenuOpenChange,
  header,
  sidebar,
  aside,
  bottomNav,
  children,
  className,
  ref,
  ...rest
}: AppFrameProps) {
  const contextI18n = useI18n()
  const names = resolveAppFrameLabels(labels, i18n ?? contextI18n)
  const isCollapsedControlled = sidebarCollapsed !== undefined
  const [internalCollapsed, setInternalCollapsed] = useState(defaultSidebarCollapsed)
  const resolvedCollapsed = isCollapsedControlled ? sidebarCollapsed : internalCollapsed

  const isMobileControlled = mobileMenuOpen !== undefined
  const [internalMobileOpen, setInternalMobileOpen] = useState(defaultMobileMenuOpen)
  const resolvedMobileOpen = isMobileControlled ? mobileMenuOpen : internalMobileOpen

  const rootRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const controllerRef = useRef<AppFrameController | null>(null)
  const stateRef = useRef({ resolvedMobileOpen, isMobileControlled, onMobileMenuOpenChange })
  stateRef.current = { resolvedMobileOpen, isMobileControlled, onMobileMenuOpenChange }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const controller = new AppFrameController(
      root,
      () => stateRef.current.resolvedMobileOpen,
      () => {
        if (!stateRef.current.isMobileControlled) setInternalMobileOpen(false)
        stateRef.current.onMobileMenuOpenChange?.(false)
      },
    )
    controllerRef.current = controller
    controller.connect()
    return () => {
      controller.disconnect()
      controllerRef.current = null
    }
  }, [])

  // On every render: the side menu may have new links.
  useEffect(() => { controllerRef.current?.sync() })

  const toggleSidebar = () => {
    const next = !resolvedCollapsed
    if (!isCollapsedControlled) setInternalCollapsed(next)
    onSidebarCollapsedChange?.(next)
  }

  const toggleMobile = (next: boolean) => {
    if (!isMobileControlled) setInternalMobileOpen(next)
    onMobileMenuOpenChange?.(next)
  }

  const hasSidebar = sidebar != null

  return (
    <div
      {...rest}
      ref={mergedRef}
      className={cls('app-frame', className)}
      role={rest.role ?? (label ? 'group' : undefined)}
      aria-label={label}
      data-sidebar-collapsed={resolvedCollapsed ? 'true' : undefined}
      data-mobile-open={resolvedMobileOpen ? 'true' : undefined}
      data-no-sidebar={!hasSidebar ? 'true' : undefined}
    >
      {skipLink && (
        <a className="app-frame-skip" href={`#${mainId}`}>{names.skipToContent}</a>
      )}
      {(header != null || hasSidebar) && (
        <header className="app-frame-header">
          {hasSidebar && (
            <button
              type="button"
              className="app-frame-menu-toggle"
              aria-expanded={resolvedMobileOpen}
              aria-label={resolvedMobileOpen ? names.closeMenu : names.openMenu}
              onClick={() => toggleMobile(!resolvedMobileOpen)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
          <div className="app-frame-header-content">{header}</div>
        </header>
      )}
      {hasSidebar && (
        <button
          type="button"
          className="app-frame-backdrop"
          tabIndex={-1}
          aria-label={names.closeMenu}
          onClick={() => toggleMobile(false)}
        />
      )}
      {hasSidebar && (
        <aside className="app-frame-sidebar" aria-label={sidebarLabel ?? names.sidebarNavigation}>
          {(collapsible || resolvedMobileOpen) && (
            <div className="app-frame-sidebar-bar">
              {collapsible && (
                <button
                  type="button"
                  className="app-frame-sidebar-toggle"
                  aria-expanded={!resolvedCollapsed}
                  aria-label={resolvedCollapsed ? names.expandSidebar : names.collapseSidebar}
                  onClick={toggleSidebar}
                >
                  <svg className="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                className="app-frame-drawer-close"
                aria-label={names.closeMenu}
                onClick={() => toggleMobile(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
          <div className="app-frame-sidebar-content">{sidebar}</div>
        </aside>
      )}
      <main id={mainId} className="app-frame-main" tabIndex={-1}>{children}</main>
      {aside != null && <div className="app-frame-aside">{aside}</div>}
      {bottomNav != null && <div className="app-frame-bottom">{bottomNav}</div>}
    </div>
  )
}
