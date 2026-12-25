import type { HTMLAttributes } from 'svelte/elements'
import type { SeatMapOptions } from '@umstack/core'

export interface SeatMapProps extends SeatMapOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof SeatMapOptions> {}

export { default as SeatMap } from './SeatMap.svelte'
export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'
