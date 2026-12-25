import type { PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends Omit<PivotTableOptions, 'onAggregatorChange' | 'onSortChange' | 'onExpandedChange' | 'onCellSelect'> {}
