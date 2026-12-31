import '@umstack/core/css/agenda-list'
import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { AgendaListController } from '@umstack/core'
import type { AgendaListOptions } from '@umstack/core'
import { useView } from './use-view.js'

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
    'headingLevel', 'label', 'readOnly', 'onSelectEvent', 'onEventMove', 'labels', 'i18n', 'class', 'ref',
  )
  const view = useView(props, () => [
    props.events, props.startDate, props.endDate, props.showEmptyDays, props.today,
    props.locale, props.timeZone, props.headingLevel, props.label, props.readOnly, props.labels,
  ], AgendaListController)

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['agenda-list', props.class]}
    >
      {view.children()}
    </section>
  )
}
