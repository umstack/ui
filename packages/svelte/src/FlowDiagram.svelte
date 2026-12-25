<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { FlowDiagramController } from '@umstack/core'
  import type { FlowDiagramOptions } from '@umstack/core'
  import type { FlowDiagramProps } from './flow-diagram.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/flow-diagram'

  let {
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, i18n, onSelect, onNodeAction, class: className, ...rest
  }: FlowDiagramProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: FlowDiagramController | undefined
  const options: FlowDiagramOptions = $derived({
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, i18n: i18n ?? contextI18n.current, onSelect, onNodeAction,
  })

  // The first content, for server rendering. It stays the same, so later updates leave the elements to the controller.
  const server = untrack(() => new FlowDiagramController(null, () => options).server())

  onMount(() => {
    controller = new FlowDiagramController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => { options; untrack(() => controller?.sync()) })
</script>

<section {...server.attributes} aria-label={label} {...rest} bind:this={root} class={['flow-diagram', className]}>{@html server.html}</section>
