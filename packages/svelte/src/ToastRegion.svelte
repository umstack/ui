<script lang="ts">
  import '@umstack/core/css/toast'
  import type { ToastPlacement } from '@umstack/core/types'
  import { onMount, type Snippet } from 'svelte'
  import type { ClassValue } from 'svelte/elements'

  interface Props {
    placement?: ToastPlacement
    label?: string
    class?: ClassValue
    regionEl?: HTMLDivElement | undefined
    children?: Snippet
  }

  let {
    placement,
    label = 'Notifications',
    class: className,
    regionEl = $bindable<HTMLDivElement | undefined>(undefined),
    children,
  }: Props = $props()

  onMount(() => {
    const node = regionEl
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
  bind:this={regionEl}
  class={['toast-region', className]}
  popover="manual"
  role="region"
  aria-label={label}
  data-placement={placement}
  aria-live="polite"
>
  {#if children}{@render children()}{/if}
</div>
