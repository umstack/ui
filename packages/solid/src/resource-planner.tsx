import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ResourcePlannerController } from '@umstack/core'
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
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ResourcePlannerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ResourcePlanner(props: ResourcePlannerProps) {
  const rest = omit(
    props,
    'resources', 'allocations', 'view', 'defaultView', 'onViewChange', 'date', 'defaultDate', 'onDateChange',
    'group', 'defaultGroup', 'onGroupChange', 'today', 'locale', 'timeZone', 'firstDayOfWeek',
    'startHour', 'endHour', 'stepMinutes', 'label', 'readOnly', 'onSelectAllocation', 'onAllocationMove', 'labels', 'i18n', 'class', 'ref',
  )
  const view = useView(props, () => [
    props.resources, props.allocations, props.view, props.date, props.group, props.today,
    props.locale, props.timeZone, props.firstDayOfWeek, props.startHour, props.endHour,
    props.stepMinutes, props.label, props.readOnly, props.labels,
  ], ResourcePlannerController)

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['resource-planner', props.class]}
    >
      {view.children()}
    </section>
  )
}
