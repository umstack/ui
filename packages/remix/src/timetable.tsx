import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, TimetableController } from '@umstack/core'
import type { TimetableOptions } from '@umstack/core'
import { useView } from './use-view.js'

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
  const render = useView(handle, TimetableController)

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('timetable', className)} aria-label={ariaLabel ?? label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
