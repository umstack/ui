import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { GanttChartController } from '@umstack/core'
import type { GanttChartOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export { updateGanttTask } from '@umstack/core'
export type {
  GanttChartLabels,
  GanttChartOptions,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
} from '@umstack/core'

export interface GanttChartProps
  extends GanttChartOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof GanttChartOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function GanttChart(props: GanttChartProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'tasks', 'links', 'scale', 'defaultScale', 'onScaleChange', 'today',
    'locale', 'firstDayOfWeek', 'label', 'readOnly', 'onSelectTask', 'onTaskChange', 'labels', 'i18n', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => GanttChartController.html(options))
  let root!: HTMLElement
  let controller: GanttChartController | undefined

  onSettled(() => {
    const current = controller = new GanttChartController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.tasks, props.links, props.scale, props.today, props.locale, props.firstDayOfWeek, props.label, props.readOnly, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      innerHTML={html}
      class={['gantt-chart', props.class]}
    />
  )
}
