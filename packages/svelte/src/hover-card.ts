import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { HoverCardOptions } from '@umstack/core'

export interface HoverCardProps extends HoverCardOptions, Omit<HTMLAttributes<HTMLSpanElement>, keyof HoverCardOptions | 'children' | 'content'> {
  children?: Snippet
  content?: Snippet
}

export { default as HoverCard } from './HoverCard.svelte'
export type { HoverCardLabels, HoverCardOptions, HoverCardPlacement } from '@umstack/core'
