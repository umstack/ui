import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, InteractiveChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface InteractiveChartProps extends InteractiveChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as InteractiveChart } from './InteractiveChart.svelte'
export type { InteractiveChartLabels, InteractiveChartOptions, InteractiveChartType } from '@umstack/core'
