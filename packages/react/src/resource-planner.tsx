import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, ResourcePlannerController } from '@umstack/core'
import type { ResourcePlannerOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import { useI18n } from './i18n.js'

export { moveResourceAllocation } from '@umstack/core'
export type {
  PlannerResource,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerLabels,
  ResourcePlannerOptions,
  ResourcePlannerView,
} from '@umstack/core'

export interface ResourcePlannerProps
  extends ResourcePlannerOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof ResourcePlannerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function ResourcePlanner(props: ResourcePlannerProps) {
  const {
    resources, allocations, view, defaultView, onViewChange, date, defaultDate, onDateChange,
    group, defaultGroup, onGroupChange, today, locale, timeZone, firstDayOfWeek,
    startHour, endHour, stepMinutes, label, readOnly, onSelectAllocation, onAllocationMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<ResourcePlannerController>(undefined)
  // The controller fills the element and takes over what the server sent, so React must not touch it again.
  const [html] = useState(() => ({ __html: ResourcePlannerController.html(options) }))
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new ResourcePlannerController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section
      aria-label={ariaLabel ?? label}
      {...rest}
      ref={mergedRef}
      className={cls('resource-planner', className)}
      // The reader can be in another time zone than the server.
      suppressHydrationWarning
      dangerouslySetInnerHTML={html}
    />
  )
}
