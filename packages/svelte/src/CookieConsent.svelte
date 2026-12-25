<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CookieConsentController } from '@umstack/core'
  import type { CookieConsentProps } from './cookie-consent.js'
  import '@umstack/core/css/cookie-consent'

  let { class: className, open = $bindable(), onOpenChange, ...options }: CookieConsentProps = $props()
  let root: HTMLDivElement
  let controller: CookieConsentController | undefined

  onMount(() => {
    controller = new CookieConsentController(root, () => ({
      ...options,
      open,
      onOpenChange: next => {
        // Keeps `bind:open` in step. Without `open` the component owns its state.
        if (open !== undefined) open = next
        onOpenChange?.(next)
      },
    }))
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    void [open, ...Object.values(options)]
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} style="display: contents"></div>
