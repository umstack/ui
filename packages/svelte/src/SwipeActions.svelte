<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SwipeActionsController, cls } from '@umstack/core'
  import type { SwipeActionsProps } from './swipe-actions.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/popover'
  import '@umstack/core/css/swipe-actions'

  let { class: className, children, ...options }: SwipeActionsProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: SwipeActionsController | undefined

  onMount(() => {
    controller = new SwipeActionsController(root, () => localized)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(localized)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('swipe-actions', className)}>
  <div class="swipe-actions-content">{#if children}{@render children()}{/if}</div>
</div>
