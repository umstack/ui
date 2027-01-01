import type { Handle } from '@remix-run/component'
import { sankeyChartView } from '@umstack/core'
import type { SankeyChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sankey-chart'

export interface SankeyChartProps extends SankeyChartOptions, ShapeFigureProps {}

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
export function SankeyChart(handle: Handle<SankeyChartProps>) {
  const contextI18n = useI18n(handle)
  return chartShape(handle, (props, id, width, zoom) => {
    const i18n = props.i18n ?? contextI18n()
    return sankeyChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width, zoom)
  })
}

export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'
