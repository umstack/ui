<script lang="ts">
  import '@umstack/core/css/app-frame'
  import { untrack } from 'svelte'
  import { AppFrameController, cls, resolveAppFrameLabels } from '@umstack/core'
  import type { AppFrameProps } from './app-frame.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    label,
    mainId = 'um-app-main',
    sidebarLabel,
    sidebarCollapsed,
    defaultSidebarCollapsed = false,
    collapsible = false,
    mobileMenuOpen,
    defaultMobileMenuOpen = false,
    labels,
    i18n: propsI18n,
    skipLink = true,
    onSidebarCollapsedChange,
    onMobileMenuOpenChange,
    header,
    sidebar,
    aside,
    bottomNav,
    children,
    class: className,
    ...rest
  }: AppFrameProps = $props()

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const names = $derived(resolveAppFrameLabels(labels, i18n))
  let internalCollapsed = $state(untrack(() => Boolean(defaultSidebarCollapsed)))
  const resolvedCollapsed = $derived(sidebarCollapsed !== undefined ? sidebarCollapsed : internalCollapsed)
  let internalMobileOpen = $state(untrack(() => Boolean(defaultMobileMenuOpen)))
  const resolvedMobileOpen = $derived(mobileMenuOpen !== undefined ? mobileMenuOpen : internalMobileOpen)
  const hasSidebar = $derived(Boolean(sidebar))
  const hasHeader = $derived(Boolean(header) || hasSidebar)

  let rootEl: HTMLDivElement | undefined = $state()
  let controller: AppFrameController | undefined

  function setCollapsed(next: boolean) {
    if (sidebarCollapsed === undefined) internalCollapsed = next
    onSidebarCollapsedChange?.(next)
  }

  function setMobileOpen(next: boolean) {
    if (mobileMenuOpen === undefined) internalMobileOpen = next
    onMobileMenuOpenChange?.(next)
  }

  $effect(() => {
    const root = rootEl
    if (!root) return
    const nextController = new AppFrameController(root, () => resolvedMobileOpen, () => setMobileOpen(false))
    controller = nextController
    untrack(() => nextController.connect())
    return () => {
      nextController.disconnect()
      if (controller === nextController) controller = undefined
    }
  })

  $effect(() => {
    void resolvedCollapsed
    void resolvedMobileOpen
    untrack(() => controller?.sync())
  })
</script>

<div
  {...rest}
  bind:this={rootEl}
  class={cls('app-frame', className as string | undefined)}
  role={rest.role ?? (label ? 'group' : undefined)}
  aria-label={label}
  data-sidebar-collapsed={resolvedCollapsed ? 'true' : undefined}
  data-mobile-open={resolvedMobileOpen ? 'true' : undefined}
  data-no-sidebar={!hasSidebar ? 'true' : undefined}
>
  {#if skipLink}
    <a class="app-frame-skip" href={`#${mainId}`}>{names.skipToContent}</a>
  {/if}
  {#if hasHeader}
    <header class="app-frame-header">
      {#if hasSidebar}
        <button
          type="button"
          class="app-frame-menu-toggle"
          aria-expanded={resolvedMobileOpen}
          aria-label={resolvedMobileOpen ? names.closeMenu : names.openMenu}
          onclick={() => setMobileOpen(!resolvedMobileOpen)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      {/if}
      <div class="app-frame-header-content">{@render header?.()}</div>
    </header>
  {/if}
  {#if hasSidebar}
    <button
      type="button"
      class="app-frame-backdrop"
      tabindex="-1"
      aria-label={names.closeMenu}
      onclick={() => setMobileOpen(false)}
    ></button>
    <aside class="app-frame-sidebar" aria-label={sidebarLabel ?? names.sidebarNavigation}>
      {#if collapsible || resolvedMobileOpen}
        <div class="app-frame-sidebar-bar">
          {#if collapsible}
            <button
              type="button"
              class="app-frame-sidebar-toggle"
              aria-expanded={!resolvedCollapsed}
              aria-label={resolvedCollapsed ? names.expandSidebar : names.collapseSidebar}
              onclick={() => setCollapsed(!resolvedCollapsed)}
            >
              <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          {/if}
          <button
            type="button"
            class="app-frame-drawer-close"
            aria-label={names.closeMenu}
            onclick={() => setMobileOpen(false)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      {/if}
      <div class="app-frame-sidebar-content">{@render sidebar?.()}</div>
    </aside>
  {/if}
  <main id={mainId} class="app-frame-main" tabindex="-1">{@render children?.()}</main>
  {#if aside}<div class="app-frame-aside">{@render aside()}</div>{/if}
  {#if bottomNav}<div class="app-frame-bottom">{@render bottomNav()}</div>{/if}
</div>
