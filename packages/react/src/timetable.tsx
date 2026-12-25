import '@umstack/core/css/timetable'
import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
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
    label, readOnly, onSelectEntry, onEntryMove, labels,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<TimetableController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new TimetableController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={ariaLabel ?? label} {...rest} ref={mergedRef} className={cls('timetable', className)} />
}
