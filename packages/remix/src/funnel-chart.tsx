import type { Handle } from '@remix-run/component'
import { funnelChartView } from '@umstack/core'
import type { FunnelChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/funnel-chart'

export interface FunnelChartProps extends FunnelChartOptions, ShapeFigureProps {}

/** Process funnel chart with proportional stages, textures, step conversion, and data table. */
export function FunnelChart(handle: Handle<FunnelChartProps>) {
  return chartShape(handle, funnelChartView)
}

export type { FunnelChartOptions, FunnelStage } from '@umstack/core'
