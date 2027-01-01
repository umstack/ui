import { merge, omit } from 'solid-js'
import { sankeyChartView } from '@umstack/core'
import type { SankeyChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sankey-chart'

export type SankeyChartProps = SankeyChartOptions & ShapeFigureProps

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
export function SankeyChart(props: SankeyChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'links', 'nodes', 'height', 'i18n')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartShapeFrame create={(id, width, zoom) => sankeyChartView(options, id, width, zoom)} rest={rest} />
}

export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'
