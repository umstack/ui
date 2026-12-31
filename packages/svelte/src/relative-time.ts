import type { HTMLAttributes } from 'svelte/elements'
import type { RelativeTimeOptions } from '@umstack/core'

export { default as RelativeTime } from './RelativeTime.svelte'
export type { RelativeTimeFormatOptions, RelativeTimeNumeric, RelativeTimeOptions, RelativeTimeSnapshot, RelativeTimeStyle, TimestampInput } from '@umstack/core'

export interface RelativeTimeProps
  extends RelativeTimeOptions,
    Omit<HTMLAttributes<HTMLSpanElement>, keyof RelativeTimeOptions | 'children'> {}
