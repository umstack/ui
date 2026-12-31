<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SwipeActionsController, cls } from '@umstack/core'
  import type { SwipeActionsProps } from './swipe-actions.js'
  import '@umstack/core/css/popover'
  import '@umstack/core/css/swipe-actions'

  let { class: className, children, ...options }: SwipeActionsProps = $props()
  let root: HTMLDivElement
  let controller: SwipeActionsController | undefined

  onMount(() => {
    controller = new SwipeActionsController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('swipe-actions', className)}>
  <div class="swipe-actions-content">{#if children}{@render children()}{/if}</div>
</div>
