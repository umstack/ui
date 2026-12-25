import '@umstack/core/css/timetable'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
} from '@umstack/core'

export interface TimetableProps extends TimetableOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function Timetable(handle: Handle<TimetableProps>) {
  let controller: TimetableController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new TimetableController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('timetable', className)} aria-label={ariaLabel ?? label} mix={[bind, mix]} />
  }
}
