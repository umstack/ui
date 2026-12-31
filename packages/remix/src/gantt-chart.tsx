import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, GanttChartController } from '@umstack/core'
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

export interface GanttChartProps extends GanttChartOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function GanttChart(handle: Handle<GanttChartProps>) {
  const render = useView(handle, GanttChartController)

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('gantt-chart', className)} aria-label={ariaLabel ?? label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
