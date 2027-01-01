<script lang="ts">
  import '@umstack/core/css/bottom-nav'
  import { untrack } from 'svelte'
  import {
    acceptsSelection,
    cls,
    handleBottomNavKeyDown,
    resolveBottomNavValue,
    safeNavigationHref,
    type BottomNavItem,
  } from '@umstack/core'
  import type { BottomNavProps } from './bottom-nav.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    items,
    label: propsLabel,
    value,
    defaultValue,
    position = 'sticky',
    onSelect,
    class: className,
    ...rest
  }: BottomNavProps = $props()

  const i18n = useI18n()
  const label = $derived(propsLabel ?? i18n.t('navigation.bottom', 'Bottom navigation'))
  let internalValue = $state(untrack(() => defaultValue))
  const activeValue = $derived(resolveBottomNavValue(items, value, internalValue))
  const itemViews = $derived(items.map(item => {
    const disabled = Boolean(item.disabled)
    const active = !disabled && item.value === activeValue
    return {
      item,
      disabled,
      active,
      href: disabled ? undefined : safeNavigationHref(item.href),
    }
  }))

  function handleClick(item: BottomNavItem, event: MouseEvent) {
    if (!acceptsSelection(event, item.disabled)) return
    if (value === undefined) internalValue = item.value
    onSelect?.(item.value, item, event)
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<nav
  {...rest}
  class={cls('bottom-nav', className as string | undefined)}
  aria-label={rest['aria-label'] ?? label}
  data-position={position}
  onkeydown={event => handleBottomNavKeyDown(event, event.currentTarget)}
>
  <ul class="bottom-nav-list">
    {#each itemViews as view (view.item.value)}
      <li class="bottom-nav-entry">
        {#if view.item.href !== undefined}
          <a
            class="bottom-nav-item"
            href={view.href}
            data-value={view.item.value}
            data-active={view.active ? 'true' : undefined}
            data-disabled={view.disabled ? 'true' : undefined}
            aria-current={view.active ? 'page' : undefined}
            aria-disabled={view.disabled ? 'true' : undefined}
            tabindex={view.disabled ? -1 : undefined}
            onclick={event => handleClick(view.item, event)}
          >
            <span class="bottom-nav-icon-wrap">
              {#if view.item.icon}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d={view.item.icon} />
                </svg>
              {/if}
              {#if view.item.badge !== undefined && view.item.badge !== ''}
                <span class="bottom-nav-badge" aria-hidden="true">{view.item.badge}</span>
              {/if}
            </span>
            <span class="bottom-nav-label">{view.item.label}</span>
            {#if view.item.badge !== undefined && view.item.badge !== ''}
              <span class="bottom-nav-sr"> ({view.item.badgeLabel ?? String(view.item.badge)})</span>
            {/if}
          </a>
        {:else}
          <button
            type="button"
            class="bottom-nav-item"
            data-value={view.item.value}
            data-active={view.active ? 'true' : undefined}
            data-disabled={view.disabled ? 'true' : undefined}
            aria-current={view.active ? 'page' : undefined}
            aria-disabled={view.disabled ? 'true' : undefined}
            disabled={view.disabled}
            onclick={event => handleClick(view.item, event)}
          >
            <span class="bottom-nav-icon-wrap">
              {#if view.item.icon}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d={view.item.icon} />
                </svg>
              {/if}
              {#if view.item.badge !== undefined && view.item.badge !== ''}
                <span class="bottom-nav-badge" aria-hidden="true">{view.item.badge}</span>
              {/if}
            </span>
            <span class="bottom-nav-label">{view.item.label}</span>
            {#if view.item.badge !== undefined && view.item.badge !== ''}
              <span class="bottom-nav-sr"> ({view.item.badgeLabel ?? String(view.item.badge)})</span>
            {/if}
          </button>
        {/if}
      </li>
    {/each}
  </ul>
</nav>
