import type { Handle } from '@remix-run/component'
import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/candlestick-chart'

export interface CandlestickChartProps extends CandlestickChartOptions, ShapeFigureProps {}

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
export function CandlestickChart(handle: Handle<CandlestickChartProps>) {
  return chartShape(handle, candlestickChartView)
}

export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'
