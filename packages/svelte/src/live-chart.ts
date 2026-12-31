import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, LiveChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface LiveChartProps extends LiveChartOptions, FigureProps {
  onPausedChange?: (paused: boolean) => void
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as LiveChart } from './LiveChart.svelte'
export type { LiveChartOptions } from '@umstack/core'
