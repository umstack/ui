import { omit } from 'solid-js'
import { funnelChartView } from '@umstack/core'
import type { FunnelChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/funnel-chart'

export type FunnelChartProps = FunnelChartOptions & ShapeFigureProps

/** Process funnel chart with proportional stages, textures, step conversion, and data table. */
export function FunnelChart(props: FunnelChartProps) {
  const rest = omit(props, 'stages', 'height', 'showPercentages')
  return <ChartShapeFrame create={(id, width) => funnelChartView(props, id, width)} rest={rest} onExport={props.onExport} />
}

export type { FunnelChartOptions, FunnelStage } from '@umstack/core'
