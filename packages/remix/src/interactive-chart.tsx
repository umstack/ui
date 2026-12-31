import type { Handle } from '@remix-run/component'
import { interactiveChartView } from '@umstack/core'
import type { InteractiveChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/interactive-chart'

export interface InteractiveChartProps extends InteractiveChartOptions, ShapeFigureProps {}

/** Line, bar, area, combo, or donut chart with zoom along the categories and export as a picture or CSV. */
export function InteractiveChart(handle: Handle<InteractiveChartProps>) {
  return chartShape(handle, interactiveChartView)
}

export type { InteractiveChartLabels, InteractiveChartOptions, InteractiveChartType } from '@umstack/core'
