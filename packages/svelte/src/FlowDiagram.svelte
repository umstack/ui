<script lang="ts">
  import { FlowDiagramController } from '@umstack/core'
  import type { FlowDiagramOptions } from '@umstack/core'
  import type { FlowDiagramProps } from './flow-diagram.js'
  import { useView } from './use-view.svelte.js'
  import ViewContent from './ViewContent.svelte'
  import '@umstack/core/css/flow-diagram'

  let {
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, i18n, onSelect, onNodeAction, class: className, ...rest
  }: FlowDiagramProps = $props()

  let root: HTMLElement
  const options: FlowDiagramOptions = $derived({
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, i18n, onSelect, onNodeAction,
  })
  const view = useView(() => root, () => options, FlowDiagramController)
</script>

<section aria-label={label} {...rest} {...view.attributes} bind:this={root} class={['flow-diagram', className]}><ViewContent nodes={view.children} /></section>
