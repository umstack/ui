import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import type { HTMLAttributes, Ref } from 'react'
import { cls, EventCalendarController } from '@umstack/core'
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
    Omit<HTMLAttributes<HTMLElement>, keyof EventCalendarOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function EventCalendar(props: EventCalendarProps) {
  const {
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, showWeekNumbers, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const content = useView(props, ref, EventCalendarController)

  return <section aria-label={ariaLabel ?? label} {...rest} {...content} className={cls('event-calendar', className)} />
}
