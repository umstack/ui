import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { GanttChartController } from '@umstack/core'
import type { GanttChartOptions } from '@umstack/core'
import { useView } from './use-view.js'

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
    'locale', 'firstDayOfWeek', 'label', 'readOnly', 'onSelectTask', 'onTaskChange', 'labels', 'i18n', 'class', 'ref',
  )
  const view = useView(
    props,
    () => [props.tasks, props.links, props.scale, props.today, props.locale, props.firstDayOfWeek, props.label, props.readOnly, props.labels],
    GanttChartController,
  )

  return (
    <section
      aria-label={props['aria-label'] ?? props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['gantt-chart', props.class]}
    >
      {view.children()}
    </section>
  )
}
