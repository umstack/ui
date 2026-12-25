<script lang="ts">
  import '@umstack/core/css/toast'
  import type { ToastPlacement } from '@umstack/core/types'
  import { onMount, type Snippet } from 'svelte'
  import type { ClassValue } from 'svelte/elements'
  import { useI18n } from './i18n.svelte.js'

  interface Props {
    placement?: ToastPlacement
    label?: string
    class?: ClassValue
    regionEl?: HTMLDivElement | undefined
    children?: Snippet
  }

  let {
    placement,
    label,
    class: className,
    regionEl = $bindable<HTMLDivElement | undefined>(undefined),
    children,
  }: Props = $props()

  const i18n = useI18n()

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
  dir={i18n.hasProvider ? i18n.direction : undefined}
  role="region"
  aria-label={label ?? i18n.t('toast.notifications', 'Notifications')}
  data-placement={placement}
  aria-live="polite"
>
  {#if children}{@render children()}{/if}
</div>
