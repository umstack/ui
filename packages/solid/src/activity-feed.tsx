import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ActivityFeedOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ActivityFeed(props: ActivityFeedProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'items', 'label', 'groupBy', 'groupWindowMs', 'timeZone', 'filterable', 'filter', 'defaultFilter',
    'expandedGroups', 'defaultExpandedGroups', 'pageSize', 'hasMore', 'loadingMore', 'typeLabels', 'labels', 'i18n',
    'onFilterChange', 'onExpandedGroupsChange', 'onLoadMore', 'class', 'ref')
  let root!: HTMLElement
  let controller: ActivityFeedController | undefined
  onSettled(() => {
    const current = controller = new ActivityFeedController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.items, props.label, props.groupBy, props.groupWindowMs, props.timeZone, props.filterable, props.filter, props.expandedGroups, props.pageSize, props.hasMore, props.loadingMore, props.typeLabels, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <section aria-label={props.label} {...rest} ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={['activity-feed', props.class]} />
}
