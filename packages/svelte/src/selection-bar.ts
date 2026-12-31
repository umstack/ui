import type { Snippet } from 'svelte'
import type { SelectionBarOptions } from '@umstack/core'

export interface SelectionBarProps extends SelectionBarOptions {
  class?: string
  children?: Snippet
}

export { default as SelectionBar } from './SelectionBar.svelte'
export type { SelectionBarAction, SelectionBarOptions } from '@umstack/core'
