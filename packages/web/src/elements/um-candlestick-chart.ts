import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartLabels, CandlestickItem, ChartColor, ChartValue, ChartZoomViewport } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/candlestick-chart'

const parsePeriods = (raw: string | null): CandlestickItem[] => parseJsonRecords(raw).map(item => ({
  label: String(item.label ?? ''),
  open: item.open as ChartValue,
  high: item.high as ChartValue,
  low: item.low as ChartValue,
  close: item.close as ChartValue,
}))

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
export class UmCandlestickChart extends UmChartShapeBase<CandlestickChartLabels> {
  static observedAttributes = [...baseShapeAttributes, 'items', 'rising-color', 'falling-color', 'min', 'max', 'height']

  private itemList: readonly CandlestickItem[] | undefined

  /** The property takes precedence over the JSON attribute; `undefined` returns to the attribute. */
  get items(): readonly CandlestickItem[] { return this.itemList ?? parsePeriods(this.getAttribute('items')) }
  set items(value: readonly CandlestickItem[] | undefined) { this.itemList = value; this.invalidate() }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport) {
    return candlestickChartView({
      ...this.baseOptions(),
      items: this.items,
      risingColor: this.numberAttribute('rising-color') as ChartColor | undefined,
      fallingColor: this.numberAttribute('falling-color') as ChartColor | undefined,
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      height: this.numberAttribute('height'),
    }, id, width, zoom)
  }
}
