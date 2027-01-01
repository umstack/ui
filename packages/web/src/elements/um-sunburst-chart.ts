import { sunburstChartView } from '@umstack/core'
import type { ChartColor, ChartValue, SunburstChartLabels, SunburstItem } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/sunburst-chart'

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const toItems = (records: Record<string, unknown>[]): SunburstItem[] => records.map(item => ({
  label: String(item.label ?? ''),
  value: item.value as ChartValue | undefined,
  color: item.color as ChartColor | undefined,
  children: Array.isArray(item.children) ? toItems(item.children.filter(isRecord)) : undefined,
}))

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
export class UmSunburstChart extends UmChartShapeBase<SunburstChartLabels> {
  static observedAttributes = [...baseShapeAttributes, 'items', 'max-depth', 'size', 'hide-total']

  private itemList: readonly SunburstItem[] | undefined

  /** The property takes precedence over the JSON attribute; `undefined` returns to the attribute. */
  get items(): readonly SunburstItem[] { return this.itemList ?? toItems(parseJsonRecords(this.getAttribute('items'))) }
  set items(value: readonly SunburstItem[] | undefined) { this.itemList = value; this.invalidate() }

  protected override createView(id: string) {
    return sunburstChartView({
      ...this.baseOptions(),
      items: this.items,
      maxDepth: this.numberAttribute('max-depth'),
      size: this.numberAttribute('size'),
      hideTotal: this.hasAttribute('hide-total'),
    }, id)
  }
}
