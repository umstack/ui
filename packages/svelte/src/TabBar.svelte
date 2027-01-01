<script lang="ts">
  import '@umstack/core/css/tab-bar'
  import { untrack } from 'svelte'
  import {
    buildTabBarView,
    cls,
    resolveTabBarValue,
    TabBarController,
    type TabBarItemView,
    type TabBarOptions,
  } from '@umstack/core'
  import type { TabBarProps } from './tab-bar.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    items,
    label: propsLabel,
    value,
    defaultValue,
    overflow = 'more',
    maxVisible,
    closable = false,
    addable = false,
    reorderable = false,
    labels,
    i18n: propsI18n,
    onSelect,
    onClose,
    onAdd,
    onReorder,
    class: className,
    ...rest
  }: TabBarProps = $props()

  let internalValue = $state(untrack(() => defaultValue))
  let menuOpen = $state(false)
  let visibleCount = $state<number | undefined>(undefined)
  let rootEl: HTMLElement | undefined = $state()
  let controller: TabBarController | undefined

  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const label = $derived(propsLabel ?? i18n.t('tabBar.label', 'Tabs'))
  const readOptions = (): TabBarOptions => ({ items, value, overflow, maxVisible, closable, addable, reorderable, labels, i18n })
  const view = $derived(buildTabBarView(readOptions(), resolveTabBarValue(items, value, internalValue), visibleCount))
  const current = $derived(view.current)

  $effect(() => {
    const root = rootEl
    if (!root) return
    const next = new TabBarController({
      root,
      getOptions: () => untrack(readOptions),
      getValue: () => untrack(() => internalValue),
      setValue: next => { internalValue = next },
      onVisibleCountChange: count => { visibleCount = count },
      onMenuOpenChange: open => { menuOpen = open },
      onSelect: (item, event) => onSelect?.(item.value, item, event),
      onClose: item => onClose?.(item.value, item),
      onAdd: () => onAdd?.(),
      onReorder: event => onReorder?.(event),
    })
    controller = next
    untrack(() => next.connect())
    return () => {
      next.disconnect()
      if (controller === next) controller = undefined
    }
  })

  $effect(() => {
    void view
    void menuOpen
    untrack(() => controller?.sync())
  })
</script>

{#snippet closeIcon()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
{/snippet}

{#snippet content({ item }: TabBarItemView)}
  {item.label}{#if item.badge !== undefined && item.badge !== ''}<span class="tab-bar-badge">{item.badge}</span>{/if}
{/snippet}

<svelte:element
  this={view.isLinkNav ? 'nav' : 'div'}
  {...rest}
  bind:this={rootEl}
  class={cls('tab-bar', className as string | undefined)}
  aria-label={view.isLinkNav ? (rest['aria-label'] ?? label) : undefined}
  data-overflow={overflow}
>
  <div
    class="tab-bar-list"
    role={view.isLinkNav ? undefined : 'tablist'}
    aria-label={view.isLinkNav ? undefined : (rest['aria-label'] ?? label)}
  >
    {#each view.entries as entry (entry.item.value)}
      <div
        class="tab-bar-entry"
        data-value={entry.item.value}
        data-active={entry.active ? 'true' : undefined}
        draggable={reorderable && !entry.disabled ? true : undefined}
        hidden={entry.hidden}
      >
        {#if entry.item.href !== undefined}
          <a
            class="tab-bar-tab"
            href={entry.href}
            data-value={entry.item.value}
            data-active={entry.active ? 'true' : undefined}
            data-disabled={entry.disabled ? 'true' : undefined}
            aria-current={entry.active ? 'page' : undefined}
            aria-disabled={entry.disabled ? 'true' : undefined}
            tabindex={entry.disabled ? -1 : undefined}
          >{@render content(entry)}</a>
        {:else}
          <button
            type="button"
            role="tab"
            class="tab-bar-tab"
            data-value={entry.item.value}
            data-active={entry.active ? 'true' : undefined}
            data-disabled={entry.disabled ? 'true' : undefined}
            aria-selected={entry.active}
            aria-controls={entry.item.panelId}
            aria-disabled={entry.disabled ? 'true' : undefined}
            disabled={entry.disabled}
            tabindex={entry.tabStop ? 0 : -1}
          >{@render content(entry)}</button>
        {/if}
        {#if entry.closable}
          <button
            type="button"
            class="tab-bar-close"
            aria-label={view.labels.close(entry.item.label)}
            aria-hidden={view.isLinkNav ? undefined : 'true'}
            tabindex={view.isLinkNav ? undefined : -1}
          >{@render closeIcon()}</button>
        {/if}
      </div>
    {/each}
  </div>

  {#if overflow === 'more'}
    <div class="tab-bar-more" hidden={view.overflow.length === 0}>
      <button type="button" class="tab-bar-more-trigger" aria-haspopup="menu" aria-expanded={menuOpen}>
        {view.labels.moreCount(view.overflow.length)}
      </button>
      <div class="tab-bar-more-menu" role="menu" aria-label={view.labels.moreMenu} hidden={!menuOpen}>
        {#each view.overflow as entry (entry.item.value)}
          <div class="tab-bar-more-row" data-value={entry.item.value} role="none">
            {#if entry.item.href !== undefined}
              <a
                role="menuitem"
                class="tab-bar-more-item"
                href={entry.href}
                data-value={entry.item.value}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                tabindex="-1"
              >{@render content(entry)}</a>
            {:else}
              <button
                type="button"
                role="menuitem"
                class="tab-bar-more-item"
                data-value={entry.item.value}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                disabled={entry.disabled}
                tabindex="-1"
              >{@render content(entry)}</button>
            {/if}
            {#if entry.closable}
              <button type="button" class="tab-bar-close" aria-label={view.labels.close(entry.item.label)} aria-hidden="true" tabindex="-1">
                {@render closeIcon()}
              </button>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if current && (reorderable || view.closeCurrent)}
    <div class="tab-bar-actions" data-value={current.item.value}>
      {#if reorderable}
        <button
          type="button"
          class="tab-bar-move-btn"
          data-step="-1"
          aria-label={view.labels.movePrevious(current.item.label)}
          aria-disabled={current.canMovePrev ? undefined : 'true'}
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <button
          type="button"
          class="tab-bar-move-btn"
          data-step="1"
          aria-label={view.labels.moveNext(current.item.label)}
          aria-disabled={current.canMoveNext ? undefined : 'true'}
        >
          <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      {/if}
      {#if view.closeCurrent}
        <button type="button" class="tab-bar-close tab-bar-close-current" aria-label={view.labels.close(current.item.label)}>
          {@render closeIcon()}
        </button>
      {/if}
    </div>
  {/if}

  {#if addable}
    <button type="button" class="tab-bar-add" aria-label={view.labels.add}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  {/if}
</svelte:element>
