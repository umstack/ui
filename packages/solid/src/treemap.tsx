import { merge, omit } from 'solid-js'
import { treemapView } from '@umstack/core'
import type { TreemapOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/treemap'

export type TreemapProps = TreemapOptions & ShapeFigureProps

/** Proportional squarified treemap with group textures, 2D keyboard navigation, and zoom/export. */
export function Treemap(props: TreemapProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'items', 'height')
  return <ChartShapeFrame create={(id, width, zoom) => treemapView(options, id, width, zoom)} rest={rest} />
}

export type { TreemapItem, TreemapOptions } from '@umstack/core'
