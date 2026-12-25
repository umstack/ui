import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof FlowDiagramOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function FlowDiagram(props: FlowDiagramProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'nodes', 'edges', 'label', 'orientation', 'selectedNodeId', 'defaultSelectedNodeId',
    'showSummary', 'showDetails', 'disabled', 'labels', 'i18n', 'onSelect', 'onNodeAction', 'class', 'ref')
  let root!: HTMLElement
  let controller: FlowDiagramController | undefined
  onSettled(() => {
    const current = controller = new FlowDiagramController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.nodes, props.edges, props.label, props.orientation, props.selectedNodeId, props.showSummary, props.showDetails, props.disabled, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['flow-diagram', props.class]} />
}
