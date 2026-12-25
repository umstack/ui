import type { HTMLAttributes } from 'svelte/elements'
import type { GanttChartOptions } from '@umstack/core'

export interface GanttChartProps
  extends GanttChartOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof GanttChartOptions> {}

export { default as GanttChart } from './GanttChart.svelte'
export { updateGanttTask } from '@umstack/core'
export type { GanttChartLabels, GanttLink, GanttScale, GanttTask, GanttTaskChangeEvent } from '@umstack/core'
