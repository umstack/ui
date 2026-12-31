import type { HTMLAttributes, Ref } from 'react'
import { cls, ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions, Omit<HTMLAttributes<HTMLElement>, keyof ActivityFeedOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function ActivityFeed(props: ActivityFeedProps) {
  const {
    items, label, groupBy, groupWindowMs, timeZone, filterable, filter, defaultFilter,
    expandedGroups, defaultExpandedGroups, pageSize, hasMore, loadingMore,
    typeLabels, labels, i18n, onFilterChange, onExpandedGroupsChange, onLoadMore,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, ActivityFeedController)

  return <section aria-label={label} {...rest} {...view} className={cls('activity-feed', className)} />
}
