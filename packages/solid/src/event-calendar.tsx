import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'

export { moveScheduleEvent } from '@umstack/core'
export type {
  EventCalendarLabels,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  ScheduleEvent,
} from '@umstack/core'

export interface EventCalendarProps
  extends EventCalendarOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof EventCalendarOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function EventCalendar(props: EventCalendarProps) {
  const rest = omit(
    props,
    'events', 'view', 'defaultView', 'onViewChange', 'date', 'defaultDate', 'onDateChange', 'today',
    'locale', 'timeZone', 'firstDayOfWeek', 'showWeekNumbers', 'startHour', 'endHour', 'stepMinutes',
    'label', 'readOnly', 'onSelectEvent', 'onEventMove', 'labels', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => EventCalendarController.html(props))
  let root!: HTMLElement
  let controller: EventCalendarController | undefined

  onSettled(() => {
    const current = controller = new EventCalendarController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [
      props.events, props.view, props.date, props.today, props.locale, props.timeZone,
      props.firstDayOfWeek, props.showWeekNumbers, props.startHour, props.endHour, props.stepMinutes,
      props.label, props.readOnly, props.labels,
    ],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      innerHTML={html}
      class={['event-calendar', props.class]}
    />
  )
}
