import type { HTMLAttributes } from 'svelte/elements'
import type { EventCalendarOptions } from '@umstack/core'

export interface EventCalendarProps
  extends EventCalendarOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof EventCalendarOptions> {}

export { default as EventCalendar } from './EventCalendar.svelte'
export { moveScheduleEvent } from '@umstack/core'
export type { EventCalendarLabels, EventCalendarMoveEvent, EventCalendarView, ScheduleEvent } from '@umstack/core'
