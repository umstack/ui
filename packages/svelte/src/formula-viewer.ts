import type { HTMLAttributes } from 'svelte/elements'
import type { FormulaViewerOptions } from '@umstack/core'

export interface FormulaViewerProps
  extends FormulaViewerOptions, Omit<HTMLAttributes<HTMLSpanElement>, 'children' | keyof FormulaViewerOptions> {}

export { default as FormulaViewer } from './FormulaViewer.svelte'
export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'
