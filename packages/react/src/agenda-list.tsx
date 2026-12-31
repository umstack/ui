import '@umstack/core/css/agenda-list'
import type { HTMLAttributes, Ref } from 'react'
import { AgendaListController, cls } from '@umstack/core'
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
    Omit<HTMLAttributes<HTMLElement>, keyof AgendaListOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function AgendaList(props: AgendaListProps) {
  const {
    events, startDate, endDate, showEmptyDays, today, locale, timeZone,
    headingLevel, label, readOnly, onSelectEvent, onEventMove, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const view = useView(props, ref, AgendaListController)

  return <section aria-label={ariaLabel ?? label} {...rest} {...view} className={cls('agenda-list', className)} />
}
