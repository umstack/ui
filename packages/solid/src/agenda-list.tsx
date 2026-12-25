import '@umstack/core/css/agenda-list'
import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AgendaListController } from '@umstack/core'
import type { AgendaListOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'events', 'startDate', 'endDate', 'showEmptyDays', 'today', 'locale', 'timeZone',
    'headingLevel', 'label', 'readOnly', 'onSelectEvent', 'onEventMove', 'labels', 'i18n', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => AgendaListController.html(options))
  let root!: HTMLElement
  let controller: AgendaListController | undefined

  onSettled(() => {
    const current = controller = new AgendaListController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [
      props.events, props.startDate, props.endDate, props.showEmptyDays, props.today,
      props.locale, props.timeZone, props.headingLevel, props.label, props.readOnly, props.labels, options.i18n,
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
