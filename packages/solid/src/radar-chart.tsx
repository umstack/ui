import { merge, omit } from 'solid-js'
import { radarChartView } from '@umstack/core'
import type { RadarChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/radar-chart'

export type RadarChartProps = RadarChartOptions & ShapeFigureProps

/** Radar chart that compares a few series over the same categories, one spoke for each category. */
export function RadarChart(props: RadarChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'categories', 'series', 'min', 'max', 'hideArea', 'height', 'i18n')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartShapeFrame create={(id, width) => radarChartView(options, id, width)} rest={rest} />
}

export type { RadarChartLabels, RadarChartOptions, RadarChartSummary } from '@umstack/core'
