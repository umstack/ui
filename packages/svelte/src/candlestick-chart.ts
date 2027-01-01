import type { HTMLAttributes } from 'svelte/elements'
import type { CandlestickChartOptions, ChartExportFormat } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface CandlestickChartProps extends CandlestickChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as CandlestickChart } from './CandlestickChart.svelte'
export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'
