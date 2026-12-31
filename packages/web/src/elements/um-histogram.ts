import { histogramView } from '@umstack/core'
import type { ChartValue, ChartZoomViewport, HistogramBinRule } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, colorFrom, parseJsonArray } from './chart-shape-base.js'
import '@umstack/core/css/histogram'

/** Frequency or density histogram of continuous numeric observations. */
export class UmHistogram extends UmChartShapeBase {
  static observedAttributes = [...baseShapeAttributes, 'values', 'bins', 'bin-edges', 'min', 'max', 'density', 'color', 'height']

  private valueList: readonly ChartValue[] | undefined
  private edgeList: readonly number[] | undefined

  get values(): readonly ChartValue[] { return this.valueList ?? (parseJsonArray(this.getAttribute('values')) as ChartValue[]) }
  set values(value: readonly ChartValue[] | undefined) { this.valueList = value; this.invalidate() }

  get binEdges(): readonly number[] | undefined {
    if (this.edgeList) return this.edgeList
    const raw = this.getAttribute('bin-edges')
    return raw === null ? undefined : parseJsonArray(raw).map(Number)
  }
  set binEdges(value: readonly number[] | undefined) { this.edgeList = value; this.invalidate() }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport) {
    const rawBins = this.getAttribute('bins')
    let bins: HistogramBinRule | undefined
    if (rawBins !== null) {
      bins = rawBins === 'auto' || rawBins === 'sturges' || rawBins === 'fd' || rawBins === 'scott'
        ? rawBins
        : Number(rawBins)
    }
    return histogramView({
      ...this.baseOptions(),
      values: this.values,
      bins,
      binEdges: this.binEdges,
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      density: this.hasAttribute('density'),
      color: colorFrom(this),
      height: this.numberAttribute('height'),
    }, id, width, zoom)
  }
}
