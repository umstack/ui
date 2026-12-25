import '@umstack/core/css/agenda-list'
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { AgendaListController, cls } from '@umstack/core'
import type { AgendaListOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type {
  AgendaListLabels,
  AgendaListMoveEvent,
  AgendaListOptions,
  ScheduleEvent,
} from '@umstack/core'

export interface AgendaListProps
  extends AgendaListOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof AgendaListOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function AgendaList(props: AgendaListProps) {
  const {
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<AgendaListController>(undefined)
  // The controller fills the element and takes over what the server sent, so React must not touch it again.
  const [html] = useState(() => ({ __html: AgendaListController.html(props) }))
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new AgendaListController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section
      aria-label={ariaLabel ?? label}
      {...rest}
      ref={mergedRef}
      className={cls('agenda-list', className)}
      // The reader can be in another time zone than the server.
      suppressHydrationWarning
      dangerouslySetInnerHTML={html}
    />
  )
}
