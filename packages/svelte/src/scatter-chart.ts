import type { HTMLAttributes } from 'svelte/elements'
import type { ScatterChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface ScatterChartProps extends ScatterChartOptions, FigureProps {
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}
export { default as ScatterChart } from './ScatterChart.svelte'
export type { ScatterChartOptions, ScatterPoint, ScatterSeries } from '@umstack/core'
