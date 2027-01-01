import { merge, omit } from 'solid-js'
import { interactiveChartView } from '@umstack/core'
import type { InteractiveChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/interactive-chart'

export type InteractiveChartProps = InteractiveChartOptions & ShapeFigureProps

/** Line, bar, area, combo, or donut chart with zoom along the categories and export as a picture or CSV. */
export function InteractiveChart(props: InteractiveChartProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'type', 'categories', 'series', 'items', 'layout', 'stacked', 'size', 'hideTotal', 'height', 'barLayout', 'zeroBaseline', 'secondaryZeroBaseline',
    'primaryAxisLabel', 'secondaryAxisLabel', 'formatSecondaryValue', 'min', 'max', 'secondaryMin', 'secondaryMax',
    'targets', 'ranges', 'comparison', 'hideLegend',
  )
  return <ChartShapeFrame create={(id, width, zoom) => interactiveChartView(options, id, width, zoom)} rest={rest} />
}

export type { InteractiveChartLabels, InteractiveChartOptions, InteractiveChartType } from '@umstack/core'
