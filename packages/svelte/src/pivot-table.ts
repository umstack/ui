import type { HTMLAttributes } from 'svelte/elements'
import type { PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof PivotTableOptions> {}

export { default as PivotTable } from './PivotTable.svelte'
export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'
