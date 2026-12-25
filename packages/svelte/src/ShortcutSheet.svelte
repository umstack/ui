<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ShortcutSheetController } from '@umstack/core'
  import type { ShortcutSheetProps } from './shortcut-sheet.js'
  import '@umstack/core/css/modal'
  import '@umstack/core/css/kbd'
  import '@umstack/core/css/shortcut-sheet'

  let { class: className, open = $bindable(), onOpenChange, ...options }: ShortcutSheetProps = $props()
  let root: HTMLDivElement
  let controller: ShortcutSheetController | undefined

  onMount(() => {
    controller = new ShortcutSheetController(root, () => ({
      ...options,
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
    void [open, ...Object.values(options)]
    untrack(() => controller?.sync())
  })
</script>

<div bind:this={root} class={className} style="display: contents"></div>
