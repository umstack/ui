<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SessionWarningController } from '@umstack/core'
  import type { SessionWarningProps } from './session-warning.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/alert-dialog'
  import '@umstack/core/css/session-warning'

  let { class: className, ...options }: SessionWarningProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: SessionWarningController | undefined

  onMount(() => {
    controller = new SessionWarningController(root, () => localized)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(localized)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} data-session-warning-root></div>
