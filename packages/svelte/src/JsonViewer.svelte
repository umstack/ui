<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { JsonViewerController } from '@umstack/core'
  import type { JsonViewerOptions } from '@umstack/core'
  import type { JsonViewerProps } from './json-viewer.js'
  import '@umstack/core/css/json-viewer'

  let {
    value, source, label, defaultExpandDepth, expandedPaths, defaultExpandedPaths,
    onExpandedPathsChange, searchable, copyable, rootName, sortKeys, maxNodes, onCopy, labels,
    class: className, ...rest
  }: JsonViewerProps = $props()

  let root: HTMLElement
  let controller: JsonViewerController | undefined
  const options: JsonViewerOptions = $derived({
    value, source, label, defaultExpandDepth, expandedPaths, defaultExpandedPaths,
    onExpandedPathsChange, searchable, copyable, rootName, sortKeys, maxNodes, onCopy, labels,
  })

  onMount(() => {
    controller = new JsonViewerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['json-viewer', className]}></section>
