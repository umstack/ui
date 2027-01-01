<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ConnectionBarController, cls } from '@umstack/core'
  import type { ConnectionBarProps } from './connection-bar.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/connection-bar'

  let { class: className, ...options }: ConnectionBarProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: ConnectionBarController | undefined

  onMount(() => {
    controller = new ConnectionBarController(root, () => localized)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(localized)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('connection-bar', className)} hidden></div>
