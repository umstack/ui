import type { Handle } from '@remix-run/component'
import { radarChartView } from '@umstack/core'
import type { RadarChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/radar-chart'

export interface RadarChartProps extends RadarChartOptions, ShapeFigureProps {}

/** Radar chart that compares a few series over the same categories, one spoke for each category. */
export function RadarChart(handle: Handle<RadarChartProps>) {
  const contextI18n = useI18n(handle)
  return chartShape(handle, (props, id, width) => {
    const i18n = props.i18n ?? contextI18n()
    return radarChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width)
  })
}

export type { RadarChartLabels, RadarChartOptions, RadarChartSummary } from '@umstack/core'
