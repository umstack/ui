<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ConnectionBarController, cls } from '@umstack/core'
  import type { ConnectionBarProps } from './connection-bar.js'
  import '@umstack/core/css/connection-bar'

  let { class: className, ...options }: ConnectionBarProps = $props()
  let root: HTMLDivElement
  let controller: ConnectionBarController | undefined

  onMount(() => {
    controller = new ConnectionBarController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('connection-bar', className)} hidden></div>
