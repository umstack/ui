import type { ActivityFeedOptions } from '@umstack/core'

export interface ActivityFeedProps extends Omit<ActivityFeedOptions, 'onFilterChange' | 'onExpandedGroupsChange' | 'onLoadMore'> {}
