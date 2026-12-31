import { treemapView } from '@umstack/core'
import type { ChartExportFormat, TreemapOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/treemap'

export interface TreemapProps extends TreemapOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Proportional squarified treemap with group textures, 2D keyboard navigation, and zoom/export. */
export function Treemap(props: TreemapProps) {
  const { items, height, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={treemapView} rest={rest} onExport={onExport} />
}

export type { TreemapItem, TreemapOptions } from '@umstack/core'
