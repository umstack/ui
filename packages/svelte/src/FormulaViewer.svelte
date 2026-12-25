<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { FormulaViewerController, formulaViewerView } from '@umstack/core'
  import type { FormulaViewerOptions } from '@umstack/core'
  import type { FormulaViewerProps } from './formula-viewer.js'
  import ViewContent from './ViewContent.svelte'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/formula-viewer'

  let {
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels, i18n,
    class: className, ...rest
  }: FormulaViewerProps = $props()

  let root: HTMLSpanElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: FormulaViewerController | undefined
  const options: FormulaViewerOptions = $derived({
    formula, display, label, showCopyButton, showSourceToggle, maxLength, onCopy, labels, i18n: i18n ?? contextI18n.current,
  })
  const view = untrack(() => formulaViewerView(options))

  onMount(() => {
    controller = new FormulaViewerController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<span {...rest} {...view.attributes} bind:this={root} class={['formula-viewer', className]}><ViewContent nodes={view.children} /></span>
