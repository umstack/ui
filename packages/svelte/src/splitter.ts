import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { SplitterOptions } from '@umstack/core'

export interface SplitterProps extends SplitterOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof SplitterOptions | 'children' | 'start' | 'end'> {
  start: Snippet
  end: Snippet
}

export { default as Splitter } from './Splitter.svelte'
export type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'
