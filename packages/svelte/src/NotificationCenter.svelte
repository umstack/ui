<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { NotificationCenterController, cls } from '@umstack/core'
  import type { NotificationCenterProps } from './notification-center.js'
  import '@umstack/core/css/popover'
  import '@umstack/core/css/notification-center'

  let { class: className, ...options }: NotificationCenterProps = $props()
  let root: HTMLDivElement
  let controller: NotificationCenterController | undefined

  onMount(() => {
    controller = new NotificationCenterController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('notification-center', className)}></div>
