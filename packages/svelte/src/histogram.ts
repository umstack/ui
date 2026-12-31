import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, HistogramOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface HistogramProps extends HistogramOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as Histogram } from './Histogram.svelte'
export type { HistogramBin, HistogramBinRule, HistogramOptions } from '@umstack/core'
