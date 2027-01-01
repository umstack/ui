import { sankeyChartView } from '@umstack/core'
import type { ChartExportFormat, SankeyChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/sankey-chart'

export interface SankeyChartProps extends SankeyChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
export function SankeyChart(props: SankeyChartProps) {
  const { links, nodes, height, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={sankeyChartView} rest={rest} onExport={onExport} />
}

export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'
