import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartOptions, ChartExportFormat } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/candlestick-chart'

export interface CandlestickChartProps extends CandlestickChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
export function CandlestickChart(props: CandlestickChartProps) {
  const { items, risingColor, fallingColor, min, max, height, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={candlestickChartView} rest={rest} onExport={onExport} />
}

export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'
