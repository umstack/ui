import '@umstack/core/css/app-frame'
import { createEffect, createSignal, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  AppFrameController,
  cls,
  resolveAppFrameLabels,
  type AppFrameLabels,
  type AppFrameOptions,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type { AppFrameLabels, AppFrameOptions }

export interface AppFrameProps extends AppFrameOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
  class?: string
  header?: JSX.Element
  sidebar?: JSX.Element
  aside?: JSX.Element
  bottomNav?: JSX.Element
  children?: JSX.Element
}

export function AppFrame(props: AppFrameProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'label', 'mainId', 'sidebarLabel', 'sidebarCollapsed', 'defaultSidebarCollapsed',
    'collapsible', 'mobileMenuOpen', 'defaultMobileMenuOpen', 'labels', 'i18n', 'skipLink',
    'onSidebarCollapsedChange', 'onMobileMenuOpenChange',
    'header', 'sidebar', 'aside', 'bottomNav', 'children', 'class',
  )

  const [internalCollapsed, setInternalCollapsed] = createSignal(untrack(() => Boolean(props.defaultSidebarCollapsed)))
  const resolvedCollapsed = () => (props.sidebarCollapsed !== undefined ? props.sidebarCollapsed : internalCollapsed())

  const [internalMobileOpen, setInternalMobileOpen] = createSignal(untrack(() => Boolean(props.defaultMobileMenuOpen)))
  const resolvedMobileOpen = () => (props.mobileMenuOpen !== undefined ? props.mobileMenuOpen : internalMobileOpen())

  const names = () => resolveAppFrameLabels(props.labels, i18n())
  const mainId = () => props.mainId ?? 'um-app-main'
  const hasSidebar = () => props.sidebar != null

  let rootEl: HTMLDivElement | undefined
  let controller: AppFrameController | undefined

  const setCollapsed = (next: boolean) => {
    if (untrack(() => props.sidebarCollapsed) === undefined) setInternalCollapsed(next)
    untrack(() => props.onSidebarCollapsedChange)?.(next)
  }

  const setMobileOpen = (next: boolean) => {
    if (untrack(() => props.mobileMenuOpen) === undefined) setInternalMobileOpen(next)
    untrack(() => props.onMobileMenuOpenChange)?.(next)
  }

  onSettled(() => {
    if (!rootEl) return
    controller = new AppFrameController(
      rootEl,
      () => untrack(resolvedMobileOpen),
      () => setMobileOpen(false),
    )
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })

  createEffect(
    () => [resolvedCollapsed(), resolvedMobileOpen()] as const,
    () => { controller?.sync() },
  )

  return (
    <div
      {...rest}
      ref={el => { rootEl = el }}
      class={cls('app-frame', props.class)}
      role={props.role ?? (props.label ? 'group' : undefined)}
      aria-label={props.label}
      data-sidebar-collapsed={resolvedCollapsed() ? 'true' : undefined}
      data-mobile-open={resolvedMobileOpen() ? 'true' : undefined}
      data-no-sidebar={!hasSidebar() ? 'true' : undefined}
    >
      <Show when={props.skipLink !== false}>
        <a class="app-frame-skip" href={`#${mainId()}`}>{names().skipToContent}</a>
      </Show>
      <Show when={props.header != null || hasSidebar()}>
        <header class="app-frame-header">
          <Show when={hasSidebar()}>
            <button
              type="button"
              class="app-frame-menu-toggle"
              aria-expanded={resolvedMobileOpen() ? 'true' : 'false'}
              aria-label={resolvedMobileOpen() ? names().closeMenu : names().openMenu}
              onClick={() => setMobileOpen(!resolvedMobileOpen())}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </Show>
          <div class="app-frame-header-content">{props.header}</div>
        </header>
      </Show>
      <Show when={hasSidebar()}>
        <button
          type="button"
          class="app-frame-backdrop"
          tabindex={-1}
          aria-label={names().closeMenu}
          onClick={() => setMobileOpen(false)}
        />
        <aside class="app-frame-sidebar" aria-label={props.sidebarLabel ?? names().sidebarNavigation}>
          <Show when={props.collapsible || resolvedMobileOpen()}>
            <div class="app-frame-sidebar-bar">
              <Show when={props.collapsible}>
                <button
                  type="button"
                  class="app-frame-sidebar-toggle"
                  aria-expanded={resolvedCollapsed() ? 'false' : 'true'}
                  aria-label={resolvedCollapsed() ? names().expandSidebar : names().collapseSidebar}
                  onClick={() => setCollapsed(!resolvedCollapsed())}
                >
                  <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              </Show>
              <button
                type="button"
                class="app-frame-drawer-close"
                aria-label={names().closeMenu}
                onClick={() => setMobileOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </Show>
          <div class="app-frame-sidebar-content">{props.sidebar}</div>
        </aside>
      </Show>
      <main id={mainId()} class="app-frame-main" tabindex={-1}>{props.children}</main>
      <Show when={props.aside != null}>
        <div class="app-frame-aside">{props.aside}</div>
      </Show>
      <Show when={props.bottomNav != null}>
        <div class="app-frame-bottom">{props.bottomNav}</div>
      </Show>
    </div>
  )
}
