<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { NotificationCenterController, cls } from '@umstack/core'
  import type { NotificationCenterProps } from './notification-center.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/popover'
  import '@umstack/core/css/notification-center'

  let { class: className, open = $bindable(), onOpenChange, ...options }: NotificationCenterProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: NotificationCenterController | undefined

  onMount(() => {
    controller = new NotificationCenterController(root, () => ({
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

<div bind:this={root} class={cls('notification-center', className)}></div>
