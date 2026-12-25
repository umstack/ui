import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'events', 'view', 'defaultView', 'onViewChange', 'date', 'defaultDate', 'onDateChange', 'today',
    'locale', 'timeZone', 'firstDayOfWeek', 'showWeekNumbers', 'startHour', 'endHour', 'stepMinutes',
    'label', 'readOnly', 'onSelectEvent', 'onEventMove', 'labels', 'i18n', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => EventCalendarController.html(options))
  let root!: HTMLElement
  let controller: EventCalendarController | undefined

  onSettled(() => {
    const current = controller = new EventCalendarController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [
      props.events, props.view, props.date, props.today, props.locale, props.timeZone,
      props.firstDayOfWeek, props.showWeekNumbers, props.startHour, props.endHour, props.stepMinutes,
      props.label, props.readOnly, props.labels, options.i18n,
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
