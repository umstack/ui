<script lang="ts">
  import '@umstack/core/css/overflow-list'
  import { useI18n } from './i18n.svelte.js'
  import { untrack } from 'svelte'
  import {
    OverflowListController,
    cls,
    formatOverflowCount,
    overflowListLabels,
    overflowListStyle,
    partitionOverflowItems,
  } from '@umstack/core'
  import type { OverflowListProps } from './overflow-list.js'

  let {
    items,
    label,
    gap,
    minVisible,
    maxVisible,
    collapseFrom = 'end',
    labels,
    onSelect,
    onOverflowChange,
    class: className,
    style,
    ...rest
  }: OverflowListProps = $props()

  const menuId = $props.id()
  let rootEl: HTMLDivElement | undefined = $state()
  let visibleCount = $state(untrack(() => (
    maxVisible !== undefined && Number.isFinite(maxVisible)
      ? Math.min(Math.max(0, Math.floor(maxVisible)), items.length)
      : items.length
  )))
  let menuOpen = $state(false)
  let activeMenuIndex = $state(-1)
  let controller: OverflowListController | undefined

  const i18n = useI18n(() => rootEl)
  const copy = $derived(overflowListLabels(labels, label, i18n.current))
  const partitioned = $derived(partitionOverflowItems(items, visibleCount, collapseFrom))
  const visibleKeys = $derived(new Set(partitioned.visible.map(item => item.key)))
  const hiddenItems = $derived(partitioned.hidden)
  const trackStyle = $derived.by(() => {
    const vars = overflowListStyle({ gap })
    return vars['--overflow-list-gap'] ? `--overflow-list-gap: ${vars['--overflow-list-gap']}` : undefined
  })

  $effect(() => {
    const el = rootEl
    if (!el) return
    // Reading a prop here would start over with every change.
    const next = untrack(() => new OverflowListController({
      getOptions: () => ({
        items,
        label,
        gap,
        minVisible,
        maxVisible,
        collapseFrom,
        labels,
        onSelect,
        onOverflowChange,
      }),
      onUpdate: state => {
        visibleCount = state.visibleCount
        menuOpen = state.menuOpen
        activeMenuIndex = state.activeMenuIndex
      },
    }))
    controller = next
    untrack(() => next.connect(el))
    return () => {
      next.disconnect()
      controller = undefined
    }
  })

  $effect(() => {
    void [...items]
    void maxVisible
    void minVisible
    void gap
    void collapseFrom
    untrack(() => controller?.sync())
  })
</script>

<div
  bind:this={rootEl}
  {...rest}
  class={cls('overflow-list', className as string | undefined)}
  style={style}
>
  <ul class="overflow-list-track" role="list" aria-label={copy.listLabel} style={trackStyle}>
    {#if collapseFrom === 'start'}
      <li class="overflow-list-entry" hidden={hiddenItems.length === 0}>
        <button
          type="button"
          class="overflow-list-trigger"
          hidden={hiddenItems.length === 0}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={formatOverflowCount(hiddenItems.length, copy.overflowTriggerLabel)}
          onclick={() => controller?.toggleMenu()}
          onkeydown={event => controller?.handleTriggerKeyDown(event)}
        >
          {formatOverflowCount(hiddenItems.length, copy.moreText)}
        </button>
      </li>
    {/if}

    {#each items as item (item.key)}
      <li
        class="overflow-list-entry"
        data-overflow-item={item.key}
        hidden={!visibleKeys.has(item.key)}
      >
        {#if item.href && !item.disabled}
          <a
            class="overflow-list-item"
            href={item.href}
            onclick={() => controller?.selectItem(item, false)}
          >
            <span>{item.label}</span>
            {#if item.badge}<span class="overflow-list-badge">{item.badge}</span>{/if}
          </a>
        {:else}
          <button
            type="button"
            class="overflow-list-item"
            disabled={item.disabled}
            aria-disabled={item.disabled ? 'true' : undefined}
            onclick={() => controller?.selectItem(item, false)}
          >
            <span>{item.label}</span>
            {#if item.badge}<span class="overflow-list-badge">{item.badge}</span>{/if}
          </button>
        {/if}
      </li>
    {/each}

    {#if collapseFrom !== 'start'}
      <li class="overflow-list-entry" hidden={hiddenItems.length === 0}>
        <button
          type="button"
          class="overflow-list-trigger"
          hidden={hiddenItems.length === 0}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={formatOverflowCount(hiddenItems.length, copy.overflowTriggerLabel)}
          onclick={() => controller?.toggleMenu()}
          onkeydown={event => controller?.handleTriggerKeyDown(event)}
        >
          {formatOverflowCount(hiddenItems.length, copy.moreText)}
        </button>
      </li>
    {/if}
  </ul>

  <div
    id={menuId}
    class="overflow-list-menu"
    role="menu"
    tabindex="-1"
    aria-label={copy.overflowMenuLabel}
    hidden={!menuOpen || hiddenItems.length === 0}
    onkeydown={event => controller?.handleMenuKeyDown(event)}
  >
    {#each hiddenItems as item, idx (item.key)}
      {#if item.href && !item.disabled}
        <a
          class="overflow-list-menu-item"
          role="menuitem"
          href={item.href}
          tabindex={idx === activeMenuIndex ? 0 : -1}
          onclick={() => controller?.selectItem(item, true)}
        >
          <span>{item.label}</span>
          {#if item.badge}<span class="overflow-list-badge">{item.badge}</span>{/if}
        </a>
      {:else}
        <button
          type="button"
          class="overflow-list-menu-item"
          role="menuitem"
          disabled={item.disabled}
          aria-disabled={item.disabled ? 'true' : undefined}
          tabindex={idx === activeMenuIndex ? 0 : -1}
          onclick={() => controller?.selectItem(item, true)}
        >
          <span>{item.label}</span>
          {#if item.badge}<span class="overflow-list-badge">{item.badge}</span>{/if}
        </button>
      {/if}
    {/each}
  </div>
</div>
