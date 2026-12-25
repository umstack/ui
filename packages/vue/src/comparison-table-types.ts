import type { ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends Omit<ComparisonTableOptions, 'onDifferencesOnlyChange' | 'onColumnAction'> {}
