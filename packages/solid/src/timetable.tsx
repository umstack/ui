import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'days', 'periods', 'entries', 'room', 'defaultRoom', 'onRoomChange', 'hideRoomFilter',
    'week', 'defaultWeek', 'onWeekChange', 'hideWeekFilter', 'layout', 'today', 'headingLevel',
    'label', 'readOnly', 'onSelectEntry', 'onEntryMove', 'labels', 'i18n', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => TimetableController.html(options))
  let root!: HTMLElement
  let controller: TimetableController | undefined

  onSettled(() => {
    const current = controller = new TimetableController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [
      props.days, props.periods, props.entries, props.room, props.hideRoomFilter, props.week, props.hideWeekFilter,
      props.layout, props.today, props.headingLevel, props.label, props.readOnly, props.labels, options.i18n,
    ],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      innerHTML={html}
      class={['timetable', props.class]}
    />
  )
}
