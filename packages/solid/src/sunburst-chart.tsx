import { merge, omit } from 'solid-js'
import { sunburstChartView } from '@umstack/core'
import type { SunburstChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sunburst-chart'

export type SunburstChartProps = SunburstChartOptions & ShapeFigureProps

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
export function SunburstChart(props: SunburstChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'items', 'maxDepth', 'size', 'hideTotal', 'i18n')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartShapeFrame create={id => sunburstChartView(options, id)} rest={rest} />
}

export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'
