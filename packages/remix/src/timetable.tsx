import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { ref, unsafeHTML } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
  TimetableWeek,
} from '@umstack/core'

export interface TimetableProps extends TimetableOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function Timetable(handle: Handle<TimetableProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  // Only the server writes the content. In the browser the controller takes over the same
  // elements, but a second `innerHTML` would replace them.
  const html = typeof document === 'undefined' ? unsafeHTML(TimetableController.html(options())) : undefined
  let controller: TimetableController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new TimetableController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('timetable', className)} aria-label={ariaLabel ?? label} mix={[bind, mix]} innerHTML={html} />
  }
}
