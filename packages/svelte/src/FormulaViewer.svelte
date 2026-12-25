<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { FormulaViewerController } from '@umstack/core'
  import type { FormulaViewerOptions } from '@umstack/core'
  import type { FormulaViewerProps } from './formula-viewer.js'
  import '@umstack/core/css/formula-viewer'

  let {
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels,
    class: className, ...rest
  }: FormulaViewerProps = $props()

  let root: HTMLSpanElement
  let controller: FormulaViewerController | undefined
  const options: FormulaViewerOptions = $derived({
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels,
  })

  onMount(() => {
    controller = new FormulaViewerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<span aria-label={label} {...rest} bind:this={root} class={['formula-viewer', className]}></span>
