import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof FlowDiagramOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function FlowDiagram(props: FlowDiagramProps) {
  const rest = omit(props, 'nodes', 'edges', 'label', 'orientation', 'selectedNodeId', 'defaultSelectedNodeId',
    'showSummary', 'showDetails', 'disabled', 'labels', 'onSelect', 'onNodeAction', 'class', 'ref')
  let root!: HTMLElement
  let controller: FlowDiagramController | undefined
  onSettled(() => {
    const current = controller = new FlowDiagramController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.nodes, props.edges, props.label, props.orientation, props.selectedNodeId, props.showSummary, props.showDetails, props.disabled, props.labels],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['flow-diagram', props.class]} />
}
