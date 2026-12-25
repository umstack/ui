<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ShortcutSheetController } from '@umstack/core'
  import type { ShortcutSheetProps } from './shortcut-sheet.js'
  import '@umstack/core/css/modal'
  import '@umstack/core/css/kbd'
  import '@umstack/core/css/shortcut-sheet'

  let { class: className, ...options }: ShortcutSheetProps = $props()
  let root: HTMLDivElement
  let controller: ShortcutSheetController | undefined

  onMount(() => {
    controller = new ShortcutSheetController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    Object.values(options)
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} style="display: contents"></div>
