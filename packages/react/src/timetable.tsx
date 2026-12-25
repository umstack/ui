import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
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
    Omit<HTMLAttributes<HTMLElement>, keyof TimetableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function Timetable(props: TimetableProps) {
  const {
    days, periods, entries, room, defaultRoom, onRoomChange, hideRoomFilter,
    week, defaultWeek, onWeekChange, hideWeekFilter, layout, today, headingLevel,
    label, readOnly, onSelectEntry, onEntryMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<HTMLElement>(null)
  const latest = useRef(options)
  const controller = useRef<TimetableController>(undefined)
  // The controller fills the element and takes over what the server sent, so React must not touch it again.
  const [html] = useState(() => ({ __html: TimetableController.html(options) }))
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new TimetableController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section
      aria-label={ariaLabel ?? label}
      {...rest}
      ref={mergedRef}
      className={cls('timetable', className)}
      // The reader can be in another time zone than the server.
      suppressHydrationWarning
      dangerouslySetInnerHTML={html}
    />
  )
}
