import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, ActivityFeedController } from '@umstack/core'
import type { ActivityFeedOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useServerView } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

export interface ActivityFeedProps extends ActivityFeedOptions, Omit<HTMLAttributes<HTMLElement>, keyof ActivityFeedOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function ActivityFeed(props: ActivityFeedProps) {
  const {
    items, label, groupBy, groupWindowMs, timeZone, filterable, filter, defaultFilter,
    expandedGroups, defaultExpandedGroups, pageSize, hasMore, loadingMore,
    typeLabels, labels, i18n, onFilterChange, onExpandedGroupsChange, onLoadMore,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<ActivityFeedController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new ActivityFeedController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  const server = useServerView(() => new ActivityFeedController(null, () => options))
  return <section {...server} aria-label={label} {...rest} ref={mergedRef} className={cls('activity-feed', className)} />
}
