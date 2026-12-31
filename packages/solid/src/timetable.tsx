import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { TimetableController } from '@umstack/core'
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
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof TimetableOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function Timetable(props: TimetableProps) {
  const rest = omit(
    props,
    'days', 'periods', 'entries', 'room', 'defaultRoom', 'onRoomChange', 'hideRoomFilter',
    'week', 'defaultWeek', 'onWeekChange', 'hideWeekFilter', 'layout', 'today', 'headingLevel',
    'label', 'readOnly', 'onSelectEntry', 'onEntryMove', 'labels', 'i18n', 'class', 'ref',
  )
  const view = useView(props, () => [
    props.days, props.periods, props.entries, props.room, props.hideRoomFilter, props.week, props.hideWeekFilter,
    props.layout, props.today, props.headingLevel, props.label, props.readOnly, props.labels,
  ], TimetableController)

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['timetable', props.class]}
    >
      {view.children()}
    </section>
  )
}
