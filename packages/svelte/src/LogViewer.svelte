<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { LogViewerController } from '@umstack/core'
  import type { LogViewerOptions } from '@umstack/core'
  import type { LogViewerProps } from './log-viewer.js'
  import '@umstack/core/css/log-viewer'

  let {
    entries, text, label, levels, defaultLevels, onLevelsChange, query, defaultQuery, onQueryChange,
    follow, defaultFollow, onFollowChange, showLineNumbers, showTimestamps, wrapLines, hideCopyButton, onCopy, labels,
    class: className, ...rest
  }: LogViewerProps = $props()

  let root: HTMLElement
  let controller: LogViewerController | undefined
  const options: LogViewerOptions = $derived({
    entries, text, label, levels, defaultLevels, onLevelsChange, query, defaultQuery, onQueryChange,
    follow, defaultFollow, onFollowChange, showLineNumbers, showTimestamps, wrapLines, hideCopyButton, onCopy, labels,
  })

  onMount(() => {
    controller = new LogViewerController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['log-viewer', className]}></section>
