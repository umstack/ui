import type { HTMLAttributes } from 'svelte/elements'
import type { JsonViewerOptions } from '@umstack/core'

export interface JsonViewerProps
  extends JsonViewerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof JsonViewerOptions> {}

export { default as JsonViewer } from './JsonViewer.svelte'
export type { JsonTreeNode, JsonValueKind, JsonViewerLabels } from '@umstack/core'
