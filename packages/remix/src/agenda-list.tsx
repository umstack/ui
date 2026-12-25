import '@umstack/core/css/agenda-list'
import { ref, unsafeHTML } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { AgendaListController, cls } from '@umstack/core'
import type { AgendaListOptions } from '@umstack/core'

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
  // Only the server writes the content. In the browser the controller takes over the same
  // elements, but a second `innerHTML` would replace them.
  const html = typeof document === 'undefined' ? unsafeHTML(AgendaListController.html(handle.props)) : undefined
  let controller: AgendaListController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new AgendaListController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('agenda-list', className)} aria-label={ariaLabel ?? label} mix={[bind, mix]} innerHTML={html} />
  }
}
