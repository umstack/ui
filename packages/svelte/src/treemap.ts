import type { HTMLAttributes } from 'svelte/elements'
import type { TreemapOptions } from '@umstack/core'

type FigureProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'color' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
export interface TreemapProps extends TreemapOptions, FigureProps {
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}
export { default as Treemap } from './Treemap.svelte'
export type { TreemapItem, TreemapOptions } from '@umstack/core'
