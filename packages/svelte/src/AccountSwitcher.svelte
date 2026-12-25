<script lang="ts">
  import '@umstack/core/css/account-switcher'
  import { untrack } from 'svelte'
  import {
    AccountSwitcherController,
    buildAccountSwitcherView,
    cls,
    resolveAccountSwitcherValue,
    type AccountSwitcherAction,
    type AccountSwitcherItem,
  } from '@umstack/core'
  import type { AccountSwitcherProps } from './account-switcher.js'

  let {
    items,
    actions,
    value,
    defaultValue,
    label,
    searchable,
    labels,
    onSelect,
    onAction,
    class: className,
    ...rest
  }: AccountSwitcherProps = $props()

  let internalValue = $state(untrack(() => defaultValue))
  let open = $state(false)
  let query = $state('')
  let rootEl: HTMLDivElement | undefined = $state()
  let controller: AccountSwitcherController | undefined

  const activeValue = $derived(resolveAccountSwitcherValue(items, value, internalValue))
  const view = $derived(buildAccountSwitcherView({ items, actions, value, defaultValue, label, searchable, labels }, activeValue, query))
  const triggerLabel = $derived(label ?? view.labels.switcher)

  $effect(() => {
    const root = rootEl
    if (!root) return
    const nextController = new AccountSwitcherController({
      root,
      onOpenChange: next => {
        open = next
        if (!next) query = ''
      },
      getLabels: () => untrack(() => view.labels),
    })
    controller = nextController
    untrack(() => nextController.connect())
    return () => {
      nextController.disconnect()
      if (controller === nextController) controller = undefined
    }
  })

  function handleSelect(item: AccountSwitcherItem, event: MouseEvent) {
    if (item.disabled) {
      event.preventDefault()
      return
    }
    if (value === undefined) internalValue = item.value
    controller?.announceSelection(item.name)
    controller?.setOpen(false, false)
    open = false
    query = ''
    onSelect?.(item.value, item, event)
  }

  function handleAction(action: AccountSwitcherAction, event: MouseEvent) {
    if (action.disabled) {
      event.preventDefault()
      return
    }
    controller?.setOpen(false, false)
    open = false
    query = ''
    onAction?.(action.value, action, event)
  }
</script>

<div {...rest} bind:this={rootEl} class={cls('account-switcher', className as string | undefined)}>
  <button
    type="button"
    class="account-switcher-trigger"
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => controller?.setOpen(!open, false)}
  >
    <span class="account-switcher-avatar" aria-hidden="true">
      {#if view.activeItem?.avatar}<img src={view.activeItem.avatar} alt="" />{:else}{view.activeInitials}{/if}
    </span>
    <span class="account-switcher-meta">
      <span class="account-switcher-name">{view.activeItem?.name ?? triggerLabel}</span>
      {#if view.activeItem?.subtitle}<span class="account-switcher-subtitle">{view.activeItem.subtitle}</span>{/if}
    </span>
    <svg class="account-switcher-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  </button>

  <div class="account-switcher-panel" role="menu" aria-label={triggerLabel} hidden={!open}>
    {#if view.showSearch}
      <input
        type="search"
        class="account-switcher-search"
        aria-label={view.labels.search}
        placeholder={view.labels.search}
        bind:value={query}
      />
    {/if}
    {#if view.totalMatches === 0}
      <p class="account-switcher-empty">{view.labels.empty}</p>
    {:else}
      {#each view.groups as group (group.name || '__default')}
        <div class="account-switcher-group" role="group" aria-label={group.name || undefined}>
          {#if group.name}<div class="account-switcher-group-label">{group.name}</div>{/if}
          {#each group.items as entry (entry.item.value)}
            {#if entry.item.href !== undefined}
              <a
                role="menuitemradio"
                aria-checked={entry.active}
                class="account-switcher-option"
                href={entry.href}
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                tabindex="-1"
                onclick={e => handleSelect(entry.item, e)}
              >
                <span class="account-switcher-avatar" aria-hidden="true">
                  {#if entry.item.avatar}<img src={entry.item.avatar} alt="" />{:else}{entry.initials}{/if}
                </span>
                <span class="account-switcher-meta">
                  <span class="account-switcher-name">{entry.item.name}</span>
                  {#if entry.item.subtitle}<span class="account-switcher-subtitle">{entry.item.subtitle}</span>{/if}
                </span>
                {#if entry.item.badge}<span class="account-switcher-badge">{entry.item.badge}</span>{/if}
                {#if entry.active}
                  <svg class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                {/if}
              </a>
            {:else}
              <button
                type="button"
                role="menuitemradio"
                aria-checked={entry.active}
                class="account-switcher-option"
                data-value={entry.item.value}
                data-active={entry.active ? 'true' : undefined}
                data-disabled={entry.disabled ? 'true' : undefined}
                aria-disabled={entry.disabled ? 'true' : undefined}
                disabled={entry.disabled}
                tabindex="-1"
                onclick={e => handleSelect(entry.item, e)}
              >
                <span class="account-switcher-avatar" aria-hidden="true">
                  {#if entry.item.avatar}<img src={entry.item.avatar} alt="" />{:else}{entry.initials}{/if}
                </span>
                <span class="account-switcher-meta">
                  <span class="account-switcher-name">{entry.item.name}</span>
                  {#if entry.item.subtitle}<span class="account-switcher-subtitle">{entry.item.subtitle}</span>{/if}
                </span>
                {#if entry.item.badge}<span class="account-switcher-badge">{entry.item.badge}</span>{/if}
                {#if entry.active}
                  <svg class="account-switcher-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                {/if}
              </button>
            {/if}
          {/each}
        </div>
      {/each}
    {/if}
    {#if view.actions.length > 0}
      <div class="account-switcher-actions" role="group" aria-label={view.labels.actions}>
        {#each view.actions as entry (entry.action.value)}
          {#if entry.action.href !== undefined}
            <a
              role="menuitem"
              class="account-switcher-action"
              href={entry.href}
              data-action={entry.action.value}
              data-disabled={entry.disabled ? 'true' : undefined}
              aria-disabled={entry.disabled ? 'true' : undefined}
              tabindex="-1"
              onclick={e => handleAction(entry.action, e)}
            >{entry.action.label}</a>
          {:else}
            <button
              type="button"
              role="menuitem"
              class="account-switcher-action"
              data-action={entry.action.value}
              data-disabled={entry.disabled ? 'true' : undefined}
              aria-disabled={entry.disabled ? 'true' : undefined}
              disabled={entry.disabled}
              tabindex="-1"
              onclick={e => handleAction(entry.action, e)}
            >{entry.action.label}</button>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
</div>
