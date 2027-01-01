import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartOptions, ChartExportFormat } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/candlestick-chart'

export interface CandlestickChartProps extends CandlestickChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
export function CandlestickChart(props: CandlestickChartProps) {
  const { items, risingColor, fallingColor, min, max, height, i18n: propI18n, onExport, ...rest } = props
  const contextI18n = useI18n()
  const i18n = propI18n ?? contextI18n
  const options = { ...props, i18n, locale: props.locale ?? i18n.locale }
  return <ChartShapeFrame options={options} create={candlestickChartView} rest={rest} onExport={onExport} />
}

export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'
