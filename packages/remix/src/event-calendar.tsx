import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { ref, unsafeHTML } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, EventCalendarController } from '@umstack/core'
import type { EventCalendarOptions } from '@umstack/core'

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
  // Only the server writes the content. In the browser the controller takes over the same
  // elements, but a second `innerHTML` would replace them.
  const html = typeof document === 'undefined' ? unsafeHTML(EventCalendarController.html(handle.props)) : undefined
  let controller: EventCalendarController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new EventCalendarController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('event-calendar', className)} aria-label={ariaLabel ?? label} mix={[bind, mix]} innerHTML={html} />
  }
}
