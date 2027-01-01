import { sunburstChartView } from '@umstack/core'
import type { ChartExportFormat, SunburstChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/sunburst-chart'

export interface SunburstChartProps extends SunburstChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
export function SunburstChart(props: SunburstChartProps) {
  const { items, maxDepth, size, hideTotal, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={sunburstChartView} rest={rest} onExport={onExport} />
}

export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'
