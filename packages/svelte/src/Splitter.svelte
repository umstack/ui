<script lang="ts">
  import { SplitterController } from '@umstack/core'
  import type { SplitterOptions } from '@umstack/core'
  import type { SplitterProps } from './splitter.js'
  import { useView } from './use-view.svelte.js'
  import '@umstack/core/css/splitter'

  let {
    orientation, size, defaultSize, minSize, maxSize, step, collapsible, disabled, label, labels, i18n, onSizeChange,
    onSizeCommit,
    start, end, class: className, ...rest
  }: SplitterProps = $props()

  let root: HTMLElement
  const options: SplitterOptions = $derived({
    orientation, size, defaultSize, minSize, maxSize, step, collapsible, disabled, label, labels, i18n, onSizeChange,
    onSizeCommit,
  })
  const view = useView(() => root, () => options, SplitterController)
</script>

<div {...view.attributes} {...rest} bind:this={root} class={['splitter', className]}>
  <div class="splitter-panel splitter-start">{@render start?.()}</div>
  <div class="splitter-handle"></div>
  <div class="splitter-panel splitter-end">{@render end?.()}</div>
</div>
