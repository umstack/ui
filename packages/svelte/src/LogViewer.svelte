<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { LogViewerController, logViewerView } from '@umstack/core'
  import type { LogViewerOptions } from '@umstack/core'
  import type { LogViewerProps } from './log-viewer.js'
  import ViewContent from './ViewContent.svelte'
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
  const view = untrack(() => logViewerView(options))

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

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['log-viewer', className]}><ViewContent nodes={view.children} /></section>
