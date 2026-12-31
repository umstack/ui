import { treemapView } from '@umstack/core'
import type { ChartColor, ChartZoomViewport, TreemapItem } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/treemap'

function parseTreemapItems(records: Record<string, unknown>[]): TreemapItem[] {
  return records.map(item => ({
    label: String(item.label ?? ''),
    value: typeof item.value === 'number' ? item.value : undefined,
    group: typeof item.group === 'string' ? item.group : undefined,
    color: item.color as ChartColor | undefined,
    children: Array.isArray(item.children)
      ? parseTreemapItems(item.children.filter((c): c is Record<string, unknown> => typeof c === 'object' && c !== null))
      : undefined,
  }))
}

/** Proportional squarified treemap with group textures, 2D keyboard navigation, and zoom/export. */
export class UmTreemap extends UmChartShapeBase {
  static observedAttributes = [...baseShapeAttributes, 'items', 'height']

  private itemList: readonly TreemapItem[] | undefined

  get items(): readonly TreemapItem[] { return this.itemList ?? parseTreemapItems(parseJsonRecords(this.getAttribute('items'))) }
  set items(value: readonly TreemapItem[] | undefined) { this.itemList = value; this.invalidate() }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport) {
    return treemapView({
      ...this.baseOptions(),
      items: this.items,
      height: this.numberAttribute('height'),
    }, id, width, zoom)
  }
}
