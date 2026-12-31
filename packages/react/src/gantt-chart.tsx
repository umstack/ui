import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import type { HTMLAttributes, Ref } from 'react'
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

export interface GanttChartProps
  extends GanttChartOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof GanttChartOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function GanttChart(props: GanttChartProps) {
  const {
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels, i18n,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const view = useView(props, ref, GanttChartController)

  return <section aria-label={ariaLabel ?? label} {...rest} {...view} className={cls('gantt-chart', className)} />
}
