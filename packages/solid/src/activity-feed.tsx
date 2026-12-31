import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ActivityFeedOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ActivityFeed(props: ActivityFeedProps) {
  const rest = omit(props, 'items', 'label', 'groupBy', 'groupWindowMs', 'timeZone', 'filterable', 'filter', 'defaultFilter',
    'expandedGroups', 'defaultExpandedGroups', 'pageSize', 'hasMore', 'loadingMore', 'typeLabels', 'labels', 'i18n',
    'onFilterChange', 'onExpandedGroupsChange', 'onLoadMore', 'class', 'ref')
  const view = useView(
    props,
    () => [props.items, props.label, props.groupBy, props.groupWindowMs, props.timeZone, props.filterable, props.filter, props.expandedGroups, props.pageSize, props.hasMore, props.loadingMore, props.typeLabels, props.labels],
    ActivityFeedController,
  )

  return (
    <section aria-label={props.label} {...rest} {...view.attributes} ref={view.ref} class={['activity-feed', props.class]}>
      {view.children()}
    </section>
  )
}
