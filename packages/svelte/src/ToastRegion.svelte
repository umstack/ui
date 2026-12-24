<script lang="ts">
  import '@umstack/core/css/toast'
  import { onMount, type Snippet } from 'svelte'

  interface Props {
    placement?: 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center'
    label?: string
    children?: Snippet
  }

  let {
    placement,
    label = 'Notifications',
    children,
  }: Props = $props()

  let regionRef: HTMLDivElement | undefined

  onMount(() => {
    const node = regionRef
    if (!node) return
    try {
      if (!node.matches(':popover-open')) node.showPopover()
    } catch {}
    return () => {
      try {
        if (node.matches(':popover-open')) node.hidePopover()
      } catch {}
    }
  })
</script>

<div
  bind:this={regionRef}
  class="toast-region"
  popover="manual"
  role="region"
  aria-label={label}
  data-placement={placement}
  aria-live="polite"
>
  {#if children}{@render children()}{/if}
</div>
