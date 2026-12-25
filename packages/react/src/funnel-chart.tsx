import { funnelChartView } from '@umstack/core'
import type { ChartExportFormat, FunnelChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/funnel-chart'

export interface FunnelChartProps extends FunnelChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Process funnel chart with proportional stages, textures, step conversion, and data table. */
export function FunnelChart(props: FunnelChartProps) {
  const { stages, height, showPercentages, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={funnelChartView} rest={rest} onExport={onExport} />
}

export type { FunnelChartOptions, FunnelStage } from '@umstack/core'
