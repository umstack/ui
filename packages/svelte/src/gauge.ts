import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, GaugeOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface GaugeProps extends GaugeOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as Gauge } from './Gauge.svelte'
export type { GaugeOptions, GaugeZone } from '@umstack/core'
