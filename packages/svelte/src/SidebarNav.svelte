<script lang="ts">
  import { untrack } from 'svelte'
  import { cls, sidebarNavToggleLabel, syncSidebarNavTitles } from '@umstack/core'
  import type { SidebarNavProps } from './sidebar-nav.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/sidebar-nav'

  let {
    label,
    collapsed,
    defaultCollapsed = false,
    collapsible = false,
    collapseLabel,
    expandLabel,
    onCollapsedChange,
    children,
    class: className,
    ...rest
  }: SidebarNavProps = $props()

  let internalCollapsed = $state(untrack(() => Boolean(defaultCollapsed)))
  const resolvedCollapsed = $derived(collapsed !== undefined ? collapsed : internalCollapsed)
  const i18n = useI18n()
  const toggleLabel = $derived(sidebarNavToggleLabel(resolvedCollapsed, { collapseLabel, expandLabel }, i18n.current))
  let navEl: HTMLElement | undefined = $state()

  $effect(() => {
    syncSidebarNavTitles(navEl, resolvedCollapsed)
  })

  function handleToggle() {
    const next = !resolvedCollapsed
    if (collapsed === undefined) internalCollapsed = next
    onCollapsedChange?.(next)
  }
</script>

<nav
  {...rest}
  bind:this={navEl}
  class={cls('sidebar-nav', className as string | undefined)}
  aria-label={rest['aria-label'] ?? label}
  data-collapsible={collapsible ? 'true' : undefined}
  data-collapsed={resolvedCollapsed ? 'true' : undefined}
>
  {#if collapsible}
    <button
      type="button"
      class="sidebar-nav-toggle"
      aria-expanded={!resolvedCollapsed}
      aria-label={toggleLabel}
      onclick={handleToggle}
    >
      <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>
  {/if}
  {@render children?.()}
</nav>
