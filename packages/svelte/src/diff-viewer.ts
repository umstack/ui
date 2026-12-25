import type { HTMLAttributes } from 'svelte/elements'
import type { DiffViewerOptions } from '@umstack/core'

export interface DiffViewerProps
  extends DiffViewerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof DiffViewerOptions> {}

export { default as DiffViewer } from './DiffViewer.svelte'
export type { DiffViewerLabels, DiffViewerResult, DiffViewerView } from '@umstack/core'
