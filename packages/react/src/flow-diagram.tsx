import type { HTMLAttributes, Ref } from 'react'
import { cls, FlowDiagramController } from '@umstack/core'
import type { FlowDiagramOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions, Omit<HTMLAttributes<HTMLElement>, keyof FlowDiagramOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function FlowDiagram(props: FlowDiagramProps) {
  const {
    nodes, edges, label, orientation, selectedNodeId, defaultSelectedNodeId,
    showSummary, showDetails, disabled, labels, i18n, onSelect, onNodeAction,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, FlowDiagramController)

  return <section aria-label={label} {...rest} {...view} className={cls('flow-diagram', className)} />
}
