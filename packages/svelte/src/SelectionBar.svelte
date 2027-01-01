<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { SelectionBarController, cls } from '@umstack/core'
  import type { SelectionBarProps } from './selection-bar.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/selection-bar'

  let { class: className, children, ...options }: SelectionBarProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: SelectionBarController | undefined

  onMount(() => {
    controller = new SelectionBarController(root, () => localized)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(localized)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={cls('selection-bar', className)} hidden>
  {#if children}<div class="selection-bar-slot">{@render children()}</div>{/if}
</div>
