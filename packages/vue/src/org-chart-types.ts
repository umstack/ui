import type { OrgChartOptions } from '@umstack/core'

export interface OrgChartProps extends Omit<OrgChartOptions, 'onSelectionChange' | 'onExpandedChange' | 'onAction'> {}
