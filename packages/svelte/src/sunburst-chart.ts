import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, SunburstChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface SunburstChartProps extends SunburstChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as SunburstChart } from './SunburstChart.svelte'
export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'
