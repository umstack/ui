import type { HTMLAttributes } from 'svelte/elements'
import type { TimetableOptions } from '@umstack/core'

export interface TimetableProps
  extends TimetableOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof TimetableOptions> {}

export { default as Timetable } from './Timetable.svelte'
export { moveTimetableEntry } from '@umstack/core'
export type { TimetableDay, TimetableEntry, TimetableLabels, TimetableMoveEvent, TimetablePeriod, TimetableWeek } from '@umstack/core'
