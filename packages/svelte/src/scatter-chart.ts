import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, ScatterChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface ScatterChartProps extends ScatterChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as ScatterChart } from './ScatterChart.svelte'
export type { ScatterChartOptions, ScatterPoint, ScatterSeries } from '@umstack/core'
