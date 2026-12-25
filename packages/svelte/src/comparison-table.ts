import type { HTMLAttributes } from 'svelte/elements'
import type { ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ComparisonTableOptions> {}

export { default as ComparisonTable } from './ComparisonTable.svelte'
export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'
