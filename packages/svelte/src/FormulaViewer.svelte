<script lang="ts">
  import { FormulaViewerController } from '@umstack/core'
  import type { FormulaViewerOptions } from '@umstack/core'
  import type { FormulaViewerProps } from './formula-viewer.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/formula-viewer'

  let {
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels, i18n,
    class: className, ...rest
  }: FormulaViewerProps = $props()

  let root: HTMLSpanElement
  const options: FormulaViewerOptions = $derived({
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels, i18n,
  })
  const view = useView(() => root, () => options, FormulaViewerController)
</script>

<span {...rest} {...view.attributes} bind:this={root} class={['formula-viewer', className]}><ViewContent nodes={view.children} /></span>
