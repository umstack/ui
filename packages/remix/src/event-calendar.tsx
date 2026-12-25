import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'
import { useView } from './use-view.js'

export { moveScheduleEvent } from '@umstack/core'
export type {
  EventCalendarLabels,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  ScheduleEvent,
} from '@umstack/core'

export interface EventCalendarProps extends EventCalendarOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function EventCalendar(handle: Handle<EventCalendarProps>) {
  const render = useView(handle, EventCalendarController)

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('event-calendar', className)} aria-label={ariaLabel ?? label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
