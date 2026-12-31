import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'
import { useView } from './use-view.js'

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
    'label', 'readOnly', 'onSelectEvent', 'onEventMove', 'labels', 'i18n', 'class', 'ref',
  )
  const view = useView(props, () => [
    props.events, props.view, props.date, props.today, props.locale, props.timeZone,
    props.firstDayOfWeek, props.showWeekNumbers, props.startHour, props.endHour, props.stepMinutes,
    props.label, props.readOnly, props.labels,
  ], EventCalendarController)

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['event-calendar', props.class]}
    >
      {view.children()}
    </section>
  )
}
