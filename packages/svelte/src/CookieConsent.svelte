<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CookieConsentController } from '@umstack/core'
  import type { CookieConsentProps } from './cookie-consent.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/cookie-consent'

  let { class: className, open = $bindable(), onOpenChange, ...options }: CookieConsentProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: CookieConsentController | undefined

  onMount(() => {
    controller = new CookieConsentController(root, () => ({
      ...localized,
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
    void [open, ...Object.values(localized)]
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} data-cookie-consent-root></div>
