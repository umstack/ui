<script lang="ts">
  import '@umstack/core/css/tab-bar'
  import { untrack } from 'svelte'
  import {
    buildTabBarView,
    cls,
    computeTabBarOverflow,
    nextTabAfterClose,
    resolveTabBarValue,
    TabBarController,
    type TabBarItem,
    type TabBarOptions,
    type TabBarOverflowSplit,
  } from '@umstack/core'
  import type { TabBarProps } from './tab-bar.js'

  let {
    items,
    label = 'Tabs',
    value,
    defaultValue,
    overflow = 'more',
    maxVisible,
    closable = false,
    addable = false,
    reorderable = false,
    labels,
    onSelect,
    onClose,
    onAdd,
    onReorder,
    class: className,
    ...rest
  }: TabBarProps = $props()

  let internalValue = $state(untrack(() => defaultValue))
  let menuOpen = $state(false)
  let measuredSplit = $state<TabBarOverflowSplit | undefined>(undefined)
  let rootEl: HTMLElement | undefined = $state()
  let controller: TabBarController | undefined

  const activeValue = $derived(resolveTabBarValue(items, value, internalValue))
  const readOptions = (): TabBarOptions => ({ items, label, value, defaultValue, overflow, maxVisible, closable, addable, reorderable, labels })
  const view = $derived.by(() => {
    const fallback = computeTabBarOverflow(items.length, { overflow, maxVisible })
    const split = measuredSplit && measuredSplit.visibleIndices.length + measuredSplit.overflowIndices.length === items.length
      ? measuredSplit
      : fallback
    return buildTabBarView(readOptions(), activeValue, split)
  })

  function handleSelect(item: TabBarItem, event?: Event) {
    if (item.disabled) {
      event?.preventDefault()
      return
    }
    if (value === undefined) internalValue = item.value
    controller?.setMenuOpen(false, false)
    menuOpen = false
    onSelect?.(item.value, item, event)
  }

  function handleClose(item: TabBarItem) {
    if (value === undefined) internalValue = nextTabAfterClose(items, item.value, activeValue)
    onClose?.(item.value, item)
  }

  function handleReorder(fromIndex: number, toIndex: number) {
    const item = items[fromIndex]
    if (!item) return
    onReorder?.({ value: item.value, fromIndex, toIndex })
  }

  function toggleMore() {
    const next = !menuOpen
    controller?.setMenuOpen(next, false)
    menuOpen = next
    if (next) queueMicrotask(() => controller?.focusMenuItem(0))
  }

  $effect(() => {
    const root = rootEl
    if (!root) return
    const nextController = new TabBarController({
      root,
      getOptions: () => untrack(readOptions),
      onOverflowChange: split => { measuredSplit = split },
      onMenuOpenChange: open => { menuOpen = open },
      requestSelect: handleSelect,
      requestClose: handleClose,
      requestReorder: handleReorder,
    })
    controller = nextController
    untrack(() => nextController.connect())
    return () => {
      nextController.disconnect()
      if (controller === nextController) controller = undefined
    }
  })

  $effect(() => {
    void items
    void overflow
    void maxVisible
    untrack(() => {
      measuredSplit = undefined
      controller?.measure()
    })
  })
</script>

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
    {#each view.visible as entry (entry.item.value)}
      <div
        class="tab-bar-entry"
        data-value={entry.item.value}
        data-index={entry.index}
        data-active={entry.active ? 'true' : undefined}
        draggable={reorderable && !entry.disabled ? true : undefined}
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
            onclick={event => handleSelect(entry.item, event)}
          >
            {entry.item.label}{#if entry.item.badge !== undefined && entry.item.badge !== ''}<span class="tab-bar-badge">{entry.item.badge}</span>{/if}
          </a>
        {:else}
          <button
            type="button"
            role="tab"
            class="tab-bar-tab"
            data-value={entry.item.value}
            data-active={entry.active ? 'true' : undefined}
            data-disabled={entry.disabled ? 'true' : undefined}
            aria-selected={entry.active}
            aria-disabled={entry.disabled ? 'true' : undefined}
            disabled={entry.disabled}
            tabindex={entry.active ? 0 : -1}
            onclick={event => handleSelect(entry.item, event)}
          >
            {entry.item.label}{#if entry.item.badge !== undefined && entry.item.badge !== ''}<span class="tab-bar-badge">{entry.item.badge}</span>{/if}
          </button>
        {/if}
        {#if entry.closable}
          <button
            type="button"
            class="tab-bar-close"
            aria-label={view.labels.close(entry.item.label)}
            onclick={event => {
              event.stopPropagation()
              handleClose(entry.item)
              controller?.announceClose(entry.item)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        {/if}
      </div>
    {/each}
  </div>

  {#if view.overflow.length > 0}
    <div class="tab-bar-more">
      <button
        type="button"
        class="tab-bar-more-trigger"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        data-has-active={view.overflowHasActive ? 'true' : undefined}
        onclick={toggleMore}
      >
        {view.labels.moreCount(view.overflow.length)}
      </button>
      <div class="tab-bar-more-menu" role="menu" aria-label={view.labels.moreMenu} hidden={!menuOpen}>
        {#each view.overflow as entry (entry.item.value)}
          <div class="tab-bar-more-row">
            {#if entry.item.href !== undefined}
              <a
                role="menuitem"
                class="tab-bar-more-item"
                href={entry.href}
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-current={entry.active ? 'page' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                tabindex="-1"
                onclick={event => handleSelect(entry.item, event)}
              >{entry.item.label}</a>
            {:else}
              <button
                type="button"
                role="menuitem"
                class="tab-bar-more-item"
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                disabled={entry.disabled}
                tabindex="-1"
                onclick={event => handleSelect(entry.item, event)}
              >{entry.item.label}</button>
            {/if}
            {#if entry.closable}
              <button
                type="button"
                class="tab-bar-close"
                aria-label={view.labels.close(entry.item.label)}
                onclick={event => {
                  event.stopPropagation()
                  handleClose(entry.item)
                  controller?.announceClose(entry.item)
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if addable}
    <button type="button" class="tab-bar-add" aria-label={view.labels.add} onclick={() => onAdd?.()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  {/if}
</svelte:element>
