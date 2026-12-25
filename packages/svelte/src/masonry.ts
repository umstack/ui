import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { MasonryOptions } from '@umstack/core'

export interface MasonryProps
  extends MasonryOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof MasonryOptions> {
  children?: Snippet
}

export { default as Masonry } from './Masonry.svelte'
export type { MasonryOptions } from '@umstack/core'
