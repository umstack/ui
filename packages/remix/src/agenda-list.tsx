import '@umstack/core/css/agenda-list'
import type { Handle, MixValue } from '@remix-run/component'
import { AgendaListController, cls } from '@umstack/core'
import type { AgendaListOptions } from '@umstack/core'
import { useView } from './use-view.js'

export type {
  AgendaListLabels,
  AgendaListMoveEvent,
  AgendaListOptions,
  ScheduleEvent,
} from '@umstack/core'

export interface AgendaListProps extends AgendaListOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function AgendaList(handle: Handle<AgendaListProps>) {
  const render = useView(handle, AgendaListController)

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('agenda-list', className)} aria-label={ariaLabel ?? label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
