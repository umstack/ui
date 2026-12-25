import type { HTMLAttributes } from 'svelte/elements'
import type { MeterOptions } from '@umstack/core'

export { default as Meter } from './Meter.svelte'
export type { MeterOptions, MeterStatus, MeterView } from '@umstack/core'

export interface MeterProps
  extends MeterOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof MeterOptions | 'children'> {}
