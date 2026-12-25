<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { DiffViewerController } from '@umstack/core'
  import type { DiffViewerOptions } from '@umstack/core'
  import type { DiffViewerProps } from './diff-viewer.js'
  import '@umstack/core/css/diff-viewer'

  let {
    oldText, newText, label, view, defaultView, onViewChange, onCompare, context, maxLength, hideViewSwitch, textLang, labels,
    class: className, ...rest
  }: DiffViewerProps = $props()

  let root: HTMLElement
  let controller: DiffViewerController | undefined
  const options: DiffViewerOptions = $derived({
    oldText, newText, label, view, defaultView, onViewChange, onCompare, context, maxLength, hideViewSwitch, textLang, labels,
  })

  onMount(() => {
    controller = new DiffViewerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<!-- The controller fills the element. -->
<section aria-label={label} {...rest} bind:this={root} class={['diff-viewer', className]}></section>
