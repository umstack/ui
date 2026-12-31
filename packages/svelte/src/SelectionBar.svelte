<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SelectionBarController, cls } from '@umstack/core'
  import type { SelectionBarProps } from './selection-bar.js'
  import '@umstack/core/css/selection-bar'

  let { class: className, children, ...options }: SelectionBarProps = $props()
  let root: HTMLDivElement
  let controller: SelectionBarController | undefined

  onMount(() => {
    controller = new SelectionBarController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('selection-bar', className)} hidden>
  {#if children}<div class="selection-bar-slot">{@render children()}</div>{/if}
</div>
