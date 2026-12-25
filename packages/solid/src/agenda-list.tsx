import '@umstack/core/css/agenda-list'
import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AgendaListController } from '@umstack/core'
import type { AgendaListOptions } from '@umstack/core'

export type {
  AgendaListLabels,
  AgendaListMoveEvent,
  AgendaListOptions,
  ScheduleEvent,
} from '@umstack/core'

export interface AgendaListProps
  extends AgendaListOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof AgendaListOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function AgendaList(props: AgendaListProps) {
  const rest = omit(
    props,
    'events', 'startDate', 'endDate', 'showEmptyDays', 'today', 'locale', 'timeZone',
    'headingLevel', 'label', 'readOnly', 'onSelectEvent', 'onEventMove', 'labels', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => AgendaListController.html(props))
  let root!: HTMLElement
  let controller: AgendaListController | undefined

  onSettled(() => {
    const current = controller = new AgendaListController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [
      props.events, props.startDate, props.endDate, props.showEmptyDays, props.today,
      props.locale, props.timeZone, props.headingLevel, props.label, props.readOnly, props.labels,
    ],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      innerHTML={html}
      class={['agenda-list', props.class]}
    />
  )
}
