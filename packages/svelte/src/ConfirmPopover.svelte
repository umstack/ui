<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ConfirmPopoverController, cls } from '@umstack/core'
  import type { ConfirmPopoverProps } from './confirm-popover.js'
  import '@umstack/core/css/popover'
  import '@umstack/core/css/confirm-popover'

  let { class: className, children, ...options }: ConfirmPopoverProps = $props()
  let root: HTMLDivElement
  let controller: ConfirmPopoverController | undefined

  onMount(() => {
    controller = new ConfirmPopoverController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('confirm-popover-root', className)}>
  <span class="confirm-popover-trigger">{#if children}{@render children()}{/if}</span>
</div>
