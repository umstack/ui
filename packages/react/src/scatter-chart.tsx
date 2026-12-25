import { scatterChartView } from '@umstack/core'
import type { ChartExportFormat, ScatterChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/scatter-chart'

export interface ScatterChartProps extends ScatterChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Two-dimensional numeric scatter plot with distinct marker shapes per series and zoom/pan support. */
export function ScatterChart(props: ScatterChartProps) {
  const { series, xLabel, yLabel, formatX, formatY, xMin, xMax, yMin, yMax, height, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={scatterChartView} rest={rest} onExport={onExport} />
}

export type { ScatterChartOptions, ScatterPoint, ScatterSeries } from '@umstack/core'
