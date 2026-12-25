import type { Handle } from '@remix-run/component'
import { scatterChartView } from '@umstack/core'
import type { ScatterChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/scatter-chart'

export interface ScatterChartProps extends ScatterChartOptions, ShapeFigureProps {}

/** Two-dimensional numeric scatter plot with distinct marker shapes per series and zoom/pan support. */
export function ScatterChart(handle: Handle<ScatterChartProps>) {
  return chartShape(handle, scatterChartView)
}

export type { ScatterChartOptions, ScatterPoint, ScatterSeries } from '@umstack/core'
