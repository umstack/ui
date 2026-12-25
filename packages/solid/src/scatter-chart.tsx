import { omit } from 'solid-js'
import { scatterChartView } from '@umstack/core'
import type { ScatterChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/scatter-chart'

export type ScatterChartProps = ScatterChartOptions & ShapeFigureProps

/** Two-dimensional numeric scatter plot with distinct marker shapes per series and zoom/pan support. */
export function ScatterChart(props: ScatterChartProps) {
  const rest = omit(props, 'series', 'xLabel', 'yLabel', 'formatX', 'formatY', 'xMin', 'xMax', 'yMin', 'yMax', 'height')
  return <ChartShapeFrame create={(id, width, zoom) => scatterChartView(props, id, width, zoom)} rest={rest} onExport={props.onExport} />
}

export type { ScatterChartOptions, ScatterPoint, ScatterSeries } from '@umstack/core'
