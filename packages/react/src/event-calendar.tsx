import '@umstack/core/css/event-calendar'
import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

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
    locale, timeZone, firstDayOfWeek, startHour, endHour, stepMinutes,
    label, readOnly, onSelectEvent, onEventMove, labels,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<EventCalendarController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new EventCalendarController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={ariaLabel ?? label} {...rest} ref={mergedRef} className={cls('event-calendar', className)} />
}
