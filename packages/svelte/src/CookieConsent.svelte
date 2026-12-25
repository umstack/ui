<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CookieConsentController } from '@umstack/core'
  import type { CookieConsentProps } from './cookie-consent.js'
  import '@umstack/core/css/cookie-consent'

  let { class: className, ...options }: CookieConsentProps = $props()
  let root: HTMLDivElement
  let controller: CookieConsentController | undefined

  onMount(() => {
    controller = new CookieConsentController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} style="display: contents"></div>
