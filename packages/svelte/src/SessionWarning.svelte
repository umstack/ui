<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SessionWarningController } from '@umstack/core'
  import type { SessionWarningProps } from './session-warning.js'
  import '@umstack/core/css/alert-dialog'
  import '@umstack/core/css/session-warning'

  let { class: className, ...options }: SessionWarningProps = $props()
  let root: HTMLDivElement
  let controller: SessionWarningController | undefined

  onMount(() => {
    controller = new SessionWarningController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} style="display: contents"></div>
