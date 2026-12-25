import type { SeatMapOptions } from '@umstack/core'

export interface SeatMapProps extends Omit<SeatMapOptions, 'onSelectionChange' | 'onItemAction'> {}
