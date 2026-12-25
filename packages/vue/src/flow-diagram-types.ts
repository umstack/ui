import type { FlowDiagramOptions } from '@umstack/core'

export interface FlowDiagramProps extends Omit<FlowDiagramOptions, 'onSelect' | 'onNodeAction'> {}
