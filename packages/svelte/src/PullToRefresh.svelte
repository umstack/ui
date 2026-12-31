<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { PullToRefreshController, cls } from '@umstack/core'
  import type { PullToRefreshProps } from './pull-to-refresh.js'
  import '@umstack/core/css/pull-to-refresh'

  let { class: className, children, ...options }: PullToRefreshProps = $props()
  let root: HTMLDivElement
  let controller: PullToRefreshController | undefined

  onMount(() => {
    controller = new PullToRefreshController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('pull-to-refresh', className)}>
  <div class="pull-to-refresh-content">{#if children}{@render children()}{/if}</div>
</div>
