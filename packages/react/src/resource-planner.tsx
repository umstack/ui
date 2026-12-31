import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import type { HTMLAttributes, Ref } from 'react'
import { cls, ResourcePlannerController } from '@umstack/core'
import type { ResourcePlannerOptions } from '@umstack/core'
import { useView } from './use-view.js'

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

export function ResourcePlanner(props: ResourcePlannerProps) {
  const {
    resources, allocations, view, defaultView, onViewChange, date, defaultDate, onDateChange,
    group, defaultGroup, onGroupChange, today, locale, timeZone, firstDayOfWeek,
    startHour, endHour, stepMinutes, label, readOnly, onSelectAllocation, onAllocationMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const content = useView(props, ref, ResourcePlannerController)

  return <section aria-label={ariaLabel ?? label} {...rest} {...content} className={cls('resource-planner', className)} />
}
