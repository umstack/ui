<script lang="ts">
  import { clickOnActivationKey } from '@umstack/core'
  import '@umstack/core/css/menu'
  import { untrack, type Snippet } from 'svelte'
  import { createCollectionItemAttachment, getCollectionContext } from './collection.svelte.js'

  interface Props {
    value?: string
    textValue?: string
    onAction?: (key: string) => void
    active?: boolean
    selected?: boolean
    disabled?: boolean
    danger?: boolean
    shortcut?: string
    icon?: Snippet
    description?: Snippet
    children?: Snippet
    onclick?: (e: MouseEvent) => void
  }

  let {
    value,
    textValue,
    onAction,
    active = false,
    selected = false,
    disabled = false,
    danger = false,
    shortcut,
    icon,
    description,
    children,
    onclick,
  }: Props = $props()

  const fallbackKey = $props.id()
  const itemKey = $derived(value ?? fallbackKey)
  const ctx = getCollectionContext()
  const attachItem = createCollectionItemAttachment(ctx, () => ({
    onAction,
    hasClick: Boolean(onclick),
  }))

  $effect(() => {
    itemKey
    textValue
    disabled
    selected
    untrack(() => ctx?.sync())
  })

  function handleClick(event: MouseEvent) {
    if (disabled || ctx?.isDisabled(itemKey)) return
    onclick?.(event)
  }

  function handleKeydown(event: KeyboardEvent) {
    if (ctx || disabled) return
    clickOnActivationKey(event)
  }
</script>

<div
  {@attach attachItem}
  class="menu-item"
  role="menuitem"
  data-collection-item=""
  data-key={itemKey}
  data-text-value={textValue}
  data-item-disabled={disabled ? '' : undefined}
  data-selected-prop={String(Boolean(selected))}
  tabindex={disabled ? -1 : 0}
  data-active={active ? 'true' : undefined}
  data-selected={selected ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-danger={danger ? 'true' : undefined}
  aria-disabled={disabled || undefined}
  onclick={handleClick}
  onkeydown={handleKeydown}
>
  {#if icon}<span class="menu-item-icon" aria-hidden="true">{@render icon()}</span>{/if}
  <span class="menu-item-content">
    {#if children}{@render children()}{/if}
    {#if description}<span class="menu-item-description">{@render description()}</span>{/if}
  </span>
  {#if shortcut}<span class="menu-item-shortcut">{shortcut}</span>{/if}
</div>
