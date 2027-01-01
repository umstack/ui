import { merge, omit } from 'solid-js'
import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/candlestick-chart'

export type CandlestickChartProps = CandlestickChartOptions & ShapeFigureProps

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
export function CandlestickChart(props: CandlestickChartProps) {
  const contextI18n = useI18n()
  const rest = omit(props, 'items', 'risingColor', 'fallingColor', 'min', 'max', 'height', 'i18n')
  const options = merge(props, {
    get locale() { return props.locale ?? (props.i18n ?? contextI18n()).locale },
    get i18n() { return props.i18n ?? contextI18n() },
  })
  return <ChartShapeFrame create={(id, width, zoom) => candlestickChartView(options, id, width, zoom)} rest={rest} />
}

export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'
