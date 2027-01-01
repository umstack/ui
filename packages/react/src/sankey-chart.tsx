import { sankeyChartView } from '@umstack/core'
import type { ChartExportFormat, SankeyChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sankey-chart'

export interface SankeyChartProps extends SankeyChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
export function SankeyChart(props: SankeyChartProps) {
  const { links, nodes, height, i18n: propI18n, onExport, ...rest } = props
  const contextI18n = useI18n()
  const i18n = propI18n ?? contextI18n
  const options = { ...props, i18n, locale: props.locale ?? i18n.locale }
  return <ChartShapeFrame options={options} create={sankeyChartView} rest={rest} onExport={onExport} />
}

export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'
