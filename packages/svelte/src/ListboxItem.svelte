<script lang="ts">
  import { clickOnActivationKey } from '@umstack/core'
  import '@umstack/core/css/listbox'
  import { untrack, type Snippet } from 'svelte'
  import { createCollectionItemAttachment, getCollectionContext } from './collection.svelte.js'

  interface Props {
    value?: string
    textValue?: string
    onAction?: (key: string) => void
    selected?: boolean
    active?: boolean
    disabled?: boolean
    startContent?: Snippet
    endContent?: Snippet
    description?: Snippet
    children?: Snippet
    onclick?: (e: MouseEvent) => void
  }

  let {
    value,
    textValue,
    onAction,
    selected = false,
    active = false,
    disabled = false,
    startContent,
    endContent,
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
  class="listbox-item"
  role="option"
  data-collection-item=""
  data-key={itemKey}
  data-text-value={textValue}
  data-item-disabled={disabled ? '' : undefined}
  data-selected-prop={String(Boolean(selected))}
  aria-selected={selected || undefined}
  data-selected={selected ? 'true' : undefined}
  data-active={active ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  tabindex={disabled ? -1 : 0}
  aria-disabled={disabled || undefined}
  onclick={handleClick}
  onkeydown={handleKeydown}
>
  {#if startContent}<span class="listbox-item-start">{@render startContent()}</span>{/if}
  <span class="listbox-item-content">
    {#if children}{@render children()}{/if}
    {#if description}<span class="listbox-item-description">{@render description()}</span>{/if}
  </span>
  {#if endContent}<span class="listbox-item-end">{@render endContent()}</span>{/if}
</div>
