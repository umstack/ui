import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, FunnelChartOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface FunnelChartProps extends FunnelChartOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as FunnelChart } from './FunnelChart.svelte'
export type { FunnelChartOptions, FunnelStage } from '@umstack/core'
