import type { Handle } from '@remix-run/component'
import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/candlestick-chart'

export interface CandlestickChartProps extends CandlestickChartOptions, ShapeFigureProps {}

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
export function CandlestickChart(handle: Handle<CandlestickChartProps>) {
  const contextI18n = useI18n(handle)
  return chartShape(handle, (props, id, width, zoom) => {
    const i18n = props.i18n ?? contextI18n()
    return candlestickChartView({ ...props, i18n, locale: props.locale ?? i18n.locale }, id, width, zoom)
  })
}

export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'
