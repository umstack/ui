import type { Handle } from '@remix-run/component'
import { radarChartView } from '@umstack/core'
import type { RadarChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/radar-chart'

export interface RadarChartProps extends RadarChartOptions, ShapeFigureProps {}

/** Radar chart that compares a few series over the same categories, one spoke for each category. */
export function RadarChart(handle: Handle<RadarChartProps>) {
  return chartShape(handle, radarChartView)
}

export type { RadarChartLabels, RadarChartOptions, RadarChartSummary } from '@umstack/core'
