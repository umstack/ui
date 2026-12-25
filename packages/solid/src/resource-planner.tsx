import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ResourcePlannerController } from '@umstack/core'
import type { ResourcePlannerOptions } from '@umstack/core'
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
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ResourcePlannerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function ResourcePlanner(props: ResourcePlannerProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'resources', 'allocations', 'view', 'defaultView', 'onViewChange', 'date', 'defaultDate', 'onDateChange',
    'group', 'defaultGroup', 'onGroupChange', 'today', 'locale', 'timeZone', 'firstDayOfWeek',
    'startHour', 'endHour', 'stepMinutes', 'label', 'readOnly', 'onSelectAllocation', 'onAllocationMove', 'labels', 'i18n', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => ResourcePlannerController.html(options))
  let root!: HTMLElement
  let controller: ResourcePlannerController | undefined

  onSettled(() => {
    const current = controller = new ResourcePlannerController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [
      props.resources, props.allocations, props.view, props.date, props.group, props.today,
      props.locale, props.timeZone, props.firstDayOfWeek, props.startHour, props.endHour,
      props.stepMinutes, props.label, props.readOnly, props.labels, options.i18n,
    ],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      innerHTML={html}
      class={['resource-planner', props.class]}
    />
  )
}
