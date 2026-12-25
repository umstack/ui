import type { HTMLAttributes } from 'svelte/elements'
import type { ChartExportFormat, TreemapOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface TreemapProps extends TreemapOptions, FigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}
export { default as Treemap } from './Treemap.svelte'
export type { TreemapItem, TreemapOptions } from '@umstack/core'
