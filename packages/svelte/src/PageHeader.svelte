<script lang="ts">
  import '@umstack/core/css/page-header'
  import { untrack } from 'svelte'
  import {
    acceptsSelection,
    cls,
    normalizePageHeaderLevel,
    resolvePageHeaderActiveTab,
    resolvePageHeaderBreadcrumbs,
    resolvePageHeaderTabs,
    safeNavigationHref,
    type PageHeaderTab,
  } from '@umstack/core'
  import type { PageHeaderProps } from './page-header.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    title,
    subtitle,
    headingLevel = 1,
    backHref,
    backLabel,
    breadcrumbs,
    breadcrumbsLabel,
    tabs,
    tabsLabel,
    activeTab,
    defaultActiveTab,
    variant = 'bordered',
    sticky = false,
    onTabSelect,
    actions,
    badge,
    children,
    class: className,
    ...rest
  }: PageHeaderProps = $props()

  const i18n = useI18n()
  let internalTab = $state(untrack(() => defaultActiveTab))
  const resolvedTab = $derived(resolvePageHeaderActiveTab(tabs, activeTab, internalTab))
  const tabViews = $derived(resolvePageHeaderTabs(tabs, resolvedTab))
  const crumbs = $derived(resolvePageHeaderBreadcrumbs(breadcrumbs))
  const safeBack = $derived(safeNavigationHref(backHref))
  const headingTag = $derived(`h${normalizePageHeaderLevel(headingLevel)}`)

  function handleTabClick(tab: PageHeaderTab, event: MouseEvent) {
    if (!acceptsSelection(event, tab.disabled)) return
    if (activeTab === undefined) internalTab = tab.value
    onTabSelect?.(tab.value, tab, event)
  }
</script>

<header
  {...rest}
  class={cls('page-header', className as string | undefined)}
  data-variant={variant}
  data-sticky={sticky ? 'true' : undefined}
  data-has-tabs={tabViews.length > 0 ? 'true' : 'false'}
>
  {#if safeBack || crumbs.length > 0}
    <div class="page-header-top">
      {#if safeBack}
        <a class="page-header-back" href={safeBack}>
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {backLabel ?? i18n.t('navigation.back', 'Back')}
        </a>
      {/if}
      {#if crumbs.length > 0}
        <nav aria-label={breadcrumbsLabel ?? i18n.t('breadcrumbs.label', 'Breadcrumb')}>
          <ol class="page-header-breadcrumbs">
            {#each crumbs as crumb, index (`${crumb.label}-${index}`)}
              <li
                class="page-header-crumb"
                data-current={crumb.current ? 'true' : undefined}
                aria-current={crumb.current ? 'page' : undefined}
              >{#if crumb.href}<a class="page-header-crumb-link" href={crumb.href}>{crumb.label}</a>{:else}<span>{crumb.label}</span>{/if}{#if !crumb.current}<span class="page-header-crumb-sep" aria-hidden="true">/</span>{/if}</li>
            {/each}
          </ol>
        </nav>
      {/if}
    </div>
  {/if}

  <div class="page-header-row">
    <div class="page-header-heading">
      <div class="page-header-title-row">
        <svelte:element this={headingTag} class="page-header-title">{title}</svelte:element>
        {#if badge}<div class="page-header-badge">{@render badge()}</div>{/if}
      </div>
      {#if subtitle}<p class="page-header-subtitle">{subtitle}</p>{/if}
    </div>
    {#if actions}<div class="page-header-actions">{@render actions()}</div>{/if}
  </div>

  {#if children}<div class="page-header-extra">{@render children()}</div>{/if}

  {#if tabViews.length > 0}
    <nav class="page-header-tabs-nav" aria-label={tabsLabel ?? i18n.t('navigation.pageSections', 'Page sections')}>
      <ul class="page-header-tabs">
        {#each tabViews as view (view.tab.value)}
          <li>
            {#if view.tab.href !== undefined}
              <a
                class="page-header-tab"
                href={view.href}
                data-value={view.tab.value}
                data-active={view.active ? 'true' : undefined}
                data-disabled={view.disabled ? 'true' : undefined}
                aria-current={view.active ? 'page' : undefined}
                aria-disabled={view.disabled ? 'true' : undefined}
                tabindex={view.disabled ? -1 : undefined}
                onclick={event => handleTabClick(view.tab, event)}
              >
                {view.tab.label}
                {#if view.tab.badge !== undefined && view.tab.badge !== ''}
                  <span class="page-header-tab-badge">{view.tab.badge}</span>
                {/if}
              </a>
            {:else}
              <button
                type="button"
                class="page-header-tab"
                data-value={view.tab.value}
                data-active={view.active ? 'true' : undefined}
                data-disabled={view.disabled ? 'true' : undefined}
                aria-current={view.active ? 'page' : undefined}
                aria-disabled={view.disabled ? 'true' : undefined}
                disabled={view.disabled}
                onclick={event => handleTabClick(view.tab, event)}
              >
                {view.tab.label}
                {#if view.tab.badge !== undefined && view.tab.badge !== ''}
                  <span class="page-header-tab-badge">{view.tab.badge}</span>
                {/if}
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    </nav>
  {/if}
</header>
