import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, RadarChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface RadarChartProps extends RadarChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as RadarChart } from './RadarChart.svelte'
export type { RadarChartLabels, RadarChartOptions, RadarChartSummary } from '@umstack/core'
