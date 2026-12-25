import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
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
    Omit<HTMLAttributes<HTMLElement>, keyof EventCalendarOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function EventCalendar(props: EventCalendarProps) {
  const {
    events, view, defaultView, onViewChange, date, defaultDate, onDateChange, today,
    locale, timeZone, firstDayOfWeek, showWeekNumbers, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<EventCalendarController>(undefined)
  // The controller fills the element and takes over what the server sent, so React must not touch it again.
  const [html] = useState(() => ({ __html: EventCalendarController.html(options) }))
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new EventCalendarController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section
      aria-label={ariaLabel ?? label}
      {...rest}
      ref={mergedRef}
      className={cls('event-calendar', className)}
      // The reader can be in another time zone than the server.
      suppressHydrationWarning
      dangerouslySetInnerHTML={html}
    />
  )
}
