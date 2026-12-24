<script lang="ts">
  import '@umstack/core/css/accordion'
  import type { AccordionVariant, SelectionMode } from '@umstack/core/types'
  import { setContext, type Snippet } from 'svelte'

  interface Props {
    variant?: AccordionVariant
    selectionMode?: SelectionMode
    showDivider?: boolean
    compact?: boolean
    disableAnimation?: boolean
    children?: Snippet
  }

  let {
    variant,
    selectionMode,
    showDivider,
    compact,
    disableAnimation,
    children,
  }: Props = $props()

  const componentId = $props.id()
  const groupName = $derived(selectionMode === 'single' ? `accordion-${componentId}` : undefined)

  setContext('um-accordion-group', {
    get name() { return groupName },
  })

  // Native `<details name>` handles exclusive mode in browsers; keep a capture
  // fallback for environments (like jsdom) without details-group enforcement.
  function closeSiblings(event: Event & { currentTarget: HTMLElement }) {
    const opened = event.target
    const root = event.currentTarget
    if (selectionMode !== 'single' || !(opened instanceof HTMLDetailsElement) || !opened.open) return
    if (opened.closest('.accordion') !== root) return
    for (const item of root.querySelectorAll<HTMLDetailsElement>('.accordion-item[open]')) {
      if (item !== opened && item.closest('.accordion') === root) item.open = false
    }
  }
</script>

<div
  class="accordion"
  data-variant={variant}
  data-show-divider={showDivider ? 'true' : undefined}
  data-compact={compact ? 'true' : undefined}
  data-disable-animation={disableAnimation ? '' : undefined}
  ontogglecapture={closeSiblings}
>
  {#if children}{@render children()}{/if}
</div>
