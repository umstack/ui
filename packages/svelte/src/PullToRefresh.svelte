<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { PullToRefreshController, cls } from '@umstack/core'
  import type { PullToRefreshProps } from './pull-to-refresh.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/pull-to-refresh'

  let { class: className, children, ...options }: PullToRefreshProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: PullToRefreshController | undefined

  onMount(() => {
    controller = new PullToRefreshController(root, () => localized)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(localized)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('pull-to-refresh', className)}>
  <div class="pull-to-refresh-content">{#if children}{@render children()}{/if}</div>
</div>
