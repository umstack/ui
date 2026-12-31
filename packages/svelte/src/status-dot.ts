import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { StatusDotOptions } from '@umstack/core'

export { default as StatusDot } from './StatusDot.svelte'
export type { StatusDotLive, StatusDotOptions, StatusDotShape, StatusDotStatus, StatusDotView } from '@umstack/core'

export interface StatusDotProps
  extends StatusDotOptions,
    Omit<HTMLAttributes<HTMLSpanElement>, keyof StatusDotOptions | 'children'> {
  children?: Snippet
}
