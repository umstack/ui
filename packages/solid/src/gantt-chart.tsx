import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { GanttChartController } from '@umstack/core'
import type { GanttChartOptions } from '@umstack/core'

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
  const rest = omit(
    props,
    'tasks', 'links', 'scale', 'defaultScale', 'onScaleChange', 'today',
    'locale', 'firstDayOfWeek', 'label', 'readOnly', 'onSelectTask', 'onTaskChange', 'labels', 'class', 'ref',
  )
  // The controller fills the element and takes over what the server sent.
  const html = untrack(() => GanttChartController.html(props))
  let root!: HTMLElement
  let controller: GanttChartController | undefined

  onSettled(() => {
    const current = controller = new GanttChartController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.tasks, props.links, props.scale, props.today, props.locale, props.firstDayOfWeek, props.label, props.readOnly, props.labels],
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
