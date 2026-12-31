<script lang="ts">
  import { LogViewerController } from '@umstack/core'
  import type { LogViewerOptions } from '@umstack/core'
  import type { LogViewerProps } from './log-viewer.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/log-viewer'

  let {
    entries, text, label, levels, defaultLevels, onLevelsChange, query, defaultQuery, onQueryChange,
    follow, defaultFollow, onFollowChange, showLineNumbers, showTimestamps, wrapLines, hideCopyButton, onCopy, labels, i18n,
    class: className, ...rest
  }: LogViewerProps = $props()

  let root: HTMLElement
  const options: LogViewerOptions = $derived({
    entries, text, label, levels, defaultLevels, onLevelsChange, query, defaultQuery, onQueryChange,
    follow, defaultFollow, onFollowChange, showLineNumbers, showTimestamps, wrapLines, hideCopyButton, onCopy, labels, i18n,
  })
  const view = useView(() => root, () => options, LogViewerController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['log-viewer', className]}><ViewContent nodes={view.children} /></section>
