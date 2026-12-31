import type { HTMLAttributes } from 'svelte/elements'
import type { CountUpOptions } from '@umstack/core'

export { default as CountUp } from './CountUp.svelte'
export type { CountUpEasing, CountUpFormatOptions, CountUpOptions } from '@umstack/core'

export interface CountUpProps
  extends CountUpOptions,
    Omit<HTMLAttributes<HTMLSpanElement>, keyof CountUpOptions | 'children'> {}
