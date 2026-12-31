import type { Handle } from '@remix-run/component'
import { treemapView } from '@umstack/core'
import type { TreemapOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/treemap'

export interface TreemapProps extends TreemapOptions, ShapeFigureProps {}

/** Proportional squarified treemap with group textures, 2D keyboard navigation, and zoom/export. */
export function Treemap(handle: Handle<TreemapProps>) {
  return chartShape(handle, treemapView)
}

export type { TreemapItem, TreemapOptions } from '@umstack/core'
