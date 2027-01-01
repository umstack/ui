import type { Handle } from '@remix-run/component'
import { sunburstChartView } from '@umstack/core'
import type { SunburstChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sunburst-chart'

export interface SunburstChartProps extends SunburstChartOptions, ShapeFigureProps {}

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
export function SunburstChart(handle: Handle<SunburstChartProps>) {
  const contextI18n = useI18n(handle)
  return chartShape(handle, (props, id) => {
    const i18n = props.i18n ?? contextI18n()
    return sunburstChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id)
  })
}

export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'
