import type { HTMLAttributes } from 'svelte/elements'
import type { FlowDiagramOptions } from '@umstack/core'

export interface FlowDiagramProps extends FlowDiagramOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof FlowDiagramOptions> {}

export { default as FlowDiagram } from './FlowDiagram.svelte'
export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'
