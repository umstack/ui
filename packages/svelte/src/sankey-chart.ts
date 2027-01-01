import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, SankeyChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface SankeyChartProps extends SankeyChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as SankeyChart } from './SankeyChart.svelte'
export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'
