import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof FlowDiagramOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function FlowDiagram(props: FlowDiagramProps) {
  const rest = omit(props, 'nodes', 'edges', 'label', 'orientation', 'selectedNodeId', 'defaultSelectedNodeId',
    'showSummary', 'showDetails', 'disabled', 'labels', 'onSelect', 'onNodeAction', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.nodes, props.edges, props.label, props.orientation, props.selectedNodeId, props.showSummary, props.showDetails, props.disabled, props.labels],
    FlowDiagramController,
  )

  return (
    <section aria-label={props.label} {...rest} {...view.attributes} ref={view.ref} class={['flow-diagram', props.class]}>
      {view.children()}
    </section>
  )
}
