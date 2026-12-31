import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import type { HTMLAttributes, Ref } from 'react'
import { cls, TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'
import { useView } from './use-view.js'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
  TimetableWeek,
} from '@umstack/core'

export interface TimetableProps
  extends TimetableOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof TimetableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function Timetable(props: TimetableProps) {
  const {
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    week, defaultWeek, onWeekChange, hideWeekFilter, layout, today, headingLevel,
    label, readOnly, onSelectEntry, onEntryMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const view = useView(props, ref, TimetableController)

  return <section aria-label={ariaLabel ?? label} {...rest} {...view} className={cls('timetable', className)} />
}
