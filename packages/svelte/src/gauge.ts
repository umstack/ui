import type { HTMLAttributes } from 'svelte/elements'
import type { GaugeOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface GaugeProps extends GaugeOptions, FigureProps {
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}
export { default as Gauge } from './Gauge.svelte'
export type { GaugeOptions, GaugeZone } from '@umstack/core'
