import type { HTMLAttributes } from 'svelte/elements'
import type { ReactionBarOptions } from '@umstack/core'

export { default as ReactionBar } from './ReactionBar.svelte'
export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps
  extends ReactionBarOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof ReactionBarOptions | 'children'> {}
