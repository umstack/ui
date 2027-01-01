import '@umstack/core/css/app-frame'
import { on, ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import {
  AppFrameController,
  cls,
  resolveAppFrameLabels,
  type AppFrameLabels,
  type AppFrameOptions,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type { AppFrameLabels, AppFrameOptions }

export interface AppFrameProps extends AppFrameOptions {
  header?: RemixNode
  sidebar?: RemixNode
  aside?: RemixNode
  bottomNav?: RemixNode
  children?: RemixNode
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function AppFrame(handle: Handle<AppFrameProps>) {
  const contextI18n = useI18n(handle)
  const i18n = () => handle.props.i18n ?? contextI18n()
  let internalCollapsed = Boolean(handle.props.defaultSidebarCollapsed)
  let internalMobileOpen = Boolean(handle.props.defaultMobileMenuOpen)
  let controller: AppFrameController | undefined

  const getCollapsed = () => handle.props.sidebarCollapsed ?? internalCollapsed
  const getMobileOpen = () => handle.props.mobileMenuOpen ?? internalMobileOpen

  const setCollapsed = (next: boolean) => {
    if (handle.props.sidebarCollapsed === undefined) {
      internalCollapsed = next
      void handle.update()
    }
    handle.props.onSidebarCollapsedChange?.(next)
  }

  const setMobileOpen = (next: boolean) => {
    if (handle.props.mobileMenuOpen === undefined) {
      internalMobileOpen = next
      void handle.update()
    }
    handle.props.onMobileMenuOpenChange?.(next)
  }

  const bindRoot = ref((node: HTMLDivElement, signal) => {
    controller = new AppFrameController(node, getMobileOpen, () => setMobileOpen(false))
    controller.connect()
    signal.addEventListener('abort', () => {
      controller?.disconnect()
      controller = undefined
    }, { once: true })
  })

  const onMenuToggle = on<HTMLButtonElement, 'click'>('click', () => setMobileOpen(!getMobileOpen()))
  const onCloseMobile = on<HTMLButtonElement, 'click'>('click', () => setMobileOpen(false))
  const onSidebarToggle = on<HTMLButtonElement, 'click'>('click', () => setCollapsed(!getCollapsed()))

  return () => {
    const props = handle.props
    const names = resolveAppFrameLabels(props.labels, i18n())
    const collapsed = getCollapsed()
    const mobileOpen = getMobileOpen()
    const mainId = props.mainId ?? 'um-app-main'
    const showSkip = props.skipLink !== false
    const hasSidebar = props.sidebar != null
    const mix = props.mix
      ? (Array.isArray(props.mix) ? [bindRoot, ...props.mix] : [bindRoot, props.mix])
      : bindRoot

    handle.queueTask(() => controller?.sync())

    return (
      <div
        class={cls('app-frame', props.class)}
        role={props.label ? 'group' : undefined}
        aria-label={props.label}
        data-sidebar-collapsed={collapsed ? 'true' : undefined}
        data-mobile-open={mobileOpen ? 'true' : undefined}
        data-no-sidebar={!hasSidebar ? 'true' : undefined}
        mix={mix}
      >
        {showSkip && <a class="app-frame-skip" href={`#${mainId}`}>{names.skipToContent}</a>}
        {(props.header != null || hasSidebar) && (
          <header class="app-frame-header">
            {hasSidebar && (
              <button
                type="button"
                class="app-frame-menu-toggle"
                aria-expanded={mobileOpen ? 'true' : 'false'}
                aria-label={mobileOpen ? names.closeMenu : names.openMenu}
                mix={onMenuToggle}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            )}
            <div class="app-frame-header-content">{props.header}</div>
          </header>
        )}
        {hasSidebar && (
          <button
            type="button"
            class="app-frame-backdrop"
            tabIndex={-1}
            aria-label={names.closeMenu}
            mix={onCloseMobile}
          />
        )}
        {hasSidebar && (
          <aside class="app-frame-sidebar" aria-label={props.sidebarLabel ?? names.sidebarNavigation}>
            {(props.collapsible || mobileOpen) && (
              <div class="app-frame-sidebar-bar">
                {props.collapsible && (
                  <button
                    type="button"
                    class="app-frame-sidebar-toggle"
                    aria-expanded={!collapsed ? 'true' : 'false'}
                    aria-label={collapsed ? names.expandSidebar : names.collapseSidebar}
                    mix={onSidebarToggle}
                  >
                    <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  class="app-frame-drawer-close"
                  aria-label={names.closeMenu}
                  mix={onCloseMobile}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
            <div class="app-frame-sidebar-content">{props.sidebar}</div>
          </aside>
        )}
        <main id={mainId} class="app-frame-main" tabIndex={-1}>{props.children}</main>
        {props.aside != null && <div class="app-frame-aside">{props.aside}</div>}
        {props.bottomNav != null && <div class="app-frame-bottom">{props.bottomNav}</div>}
      </div>
    )
  }
}
