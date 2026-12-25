import type { TimetableOptions } from '@umstack/core'

export interface TimetableProps
  extends Omit<TimetableOptions, 'onRoomChange' | 'onWeekChange' | 'onSelectEntry' | 'onEntryMove'> {}
