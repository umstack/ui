import type { HTMLAttributes } from 'svelte/elements'
import type { OverflowListOptions } from '@umstack/core'

export interface OverflowListProps
  extends OverflowListOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof OverflowListOptions> {}

export { default as OverflowList } from './OverflowList.svelte'
export type { OverflowCollapseFrom, OverflowListItem, OverflowListLabels, OverflowListOptions } from '@umstack/core'
