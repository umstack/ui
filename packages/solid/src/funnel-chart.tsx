import { merge, omit } from 'solid-js'
import { funnelChartView } from '@umstack/core'
import type { FunnelChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/funnel-chart'

export type FunnelChartProps = FunnelChartOptions & ShapeFigureProps

/** Process funnel chart with proportional stages, textures, step conversion, and data table. */
export function FunnelChart(props: FunnelChartProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'stages', 'height', 'showPercentages')
  return <ChartShapeFrame create={(id, width) => funnelChartView(options, id, width)} rest={rest} />
}

export type { FunnelChartOptions, FunnelStage } from '@umstack/core'
