import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { SplitTabsOptions } from '@umstack/core'

export interface SplitTabsProps
  extends SplitTabsOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof SplitTabsOptions> {
  start?: Snippet
  end?: Snippet
}

export { default as SplitTabs } from './SplitTabs.svelte'
export type { ContainerBreakpoint, SplitSide, SplitTabsMode, SplitTabsOptions } from '@umstack/core'
