import type { VirtualTableOptions } from '@umstack/core'

export interface VirtualTableProps extends Omit<VirtualTableOptions, 'onSortChange' | 'onSelectionChange' | 'onRowAction' | 'onRangeChange'> {}
