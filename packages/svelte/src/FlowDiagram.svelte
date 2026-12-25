<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { FlowDiagramController } from '@umstack/core'
  import type { FlowDiagramOptions } from '@umstack/core'
  import type { FlowDiagramProps } from './flow-diagram.js'
  import '@umstack/core/css/flow-diagram'

  let {
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, onSelect, onNodeAction, class: className, ...rest
  }: FlowDiagramProps = $props()

  let root: HTMLElement
  let controller: FlowDiagramController | undefined
  const options: FlowDiagramOptions = $derived({
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, onSelect, onNodeAction,
  })

  onMount(() => {
    controller = new FlowDiagramController(root, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section aria-label={label} {...rest} bind:this={root} class={['flow-diagram', className]}></section>
