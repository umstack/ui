<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ShortcutSheetController } from '@umstack/core'
  import type { ShortcutSheetProps } from './shortcut-sheet.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/modal'
  import '@umstack/core/css/kbd'
  import '@umstack/core/css/shortcut-sheet'

  let { class: className, open = $bindable(), onOpenChange, ...options }: ShortcutSheetProps = $props()
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  let root: HTMLDivElement
  let controller: ShortcutSheetController | undefined

  onMount(() => {
    controller = new ShortcutSheetController(root, () => ({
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

<div bind:this={root} class={className} data-shortcut-sheet-root></div>
