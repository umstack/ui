import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ActivityFeedOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ActivityFeed(props: ActivityFeedProps) {
  const rest = omit(props, 'items', 'label', 'groupBy', 'groupWindowMs', 'timeZone', 'filterable', 'filter', 'defaultFilter',
    'expandedGroups', 'defaultExpandedGroups', 'pageSize', 'hasMore', 'loadingMore', 'typeLabels', 'labels',
    'onFilterChange', 'onExpandedGroupsChange', 'onLoadMore', 'class', 'ref')
  let root!: HTMLElement
  let controller: ActivityFeedController | undefined
  onSettled(() => {
    const current = controller = new ActivityFeedController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.label, props.groupBy, props.groupWindowMs, props.timeZone, props.filterable, props.filter, props.expandedGroups, props.pageSize, props.hasMore, props.loadingMore, props.typeLabels, props.labels],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['activity-feed', props.class]} />
}
