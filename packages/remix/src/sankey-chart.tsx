import type { Handle } from '@remix-run/component'
import { sankeyChartView } from '@umstack/core'
import type { SankeyChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/sankey-chart'

export interface SankeyChartProps extends SankeyChartOptions, ShapeFigureProps {}

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
export function SankeyChart(handle: Handle<SankeyChartProps>) {
  return chartShape(handle, sankeyChartView)
}

export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'
