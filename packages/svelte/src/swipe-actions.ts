import type { Snippet } from 'svelte'
import type { SwipeActionsOptions } from '@umstack/core'

export interface SwipeActionsProps extends SwipeActionsOptions {
  class?: string
  children?: Snippet
}

export { default as SwipeActions } from './SwipeActions.svelte'
export type { SwipeActionItem, SwipeActionsOptions } from '@umstack/core'
