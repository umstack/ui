import type { Handle } from '@remix-run/component'
import { sunburstChartView } from '@umstack/core'
import type { SunburstChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/sunburst-chart'

export interface SunburstChartProps extends SunburstChartOptions, ShapeFigureProps {}

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
export function SunburstChart(handle: Handle<SunburstChartProps>) {
  return chartShape(handle, sunburstChartView)
}

export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'
