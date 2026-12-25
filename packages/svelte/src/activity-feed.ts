import type { HTMLAttributes } from 'svelte/elements'
import type { ActivityFeedOptions } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof ActivityFeedOptions> {}

export { default as ActivityFeed } from './ActivityFeed.svelte'
export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'
