import type { Snippet } from 'svelte'
import type { PullToRefreshOptions } from '@umstack/core'

export interface PullToRefreshProps extends PullToRefreshOptions {
  class?: string
  children?: Snippet
}

export { default as PullToRefresh } from './PullToRefresh.svelte'
export type { PullToRefreshOptions, PullToRefreshState } from '@umstack/core'
