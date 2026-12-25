import type { HTMLAttributes } from 'svelte/elements'
import type { CountdownOptions } from '@umstack/core'

export { default as Countdown } from './Countdown.svelte'
export type { CountdownLabels, CountdownOptions, CountdownParts, CountdownSegment, CountdownUnit, CountdownVariant, CountdownView } from '@umstack/core'

export interface CountdownProps
  extends CountdownOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof CountdownOptions | 'children'> {}
