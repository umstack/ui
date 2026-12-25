import type { EventCalendarOptions } from '@umstack/core'

export interface EventCalendarProps
  extends Omit<EventCalendarOptions, 'onViewChange' | 'onDateChange' | 'onSelectEvent' | 'onEventMove'> {}
