import { liveChartView } from '@umstack/core'
import type { ChartColor, ChartSeries, ChartZoomViewport, LiveChartMemory } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonArray, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/live-chart'

function parseSeries(raw: string | null): ChartSeries[] {
  return parseJsonRecords(raw).map(item => ({
    name: String(item.name ?? ''),
    values: Array.isArray(item.values) ? item.values : [],
    color: item.color as ChartColor | undefined,
  }))
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export class UmLiveChart extends UmChartShapeBase {
  static observedAttributes = [
    ...baseShapeAttributes,
    'categories', 'series', 'window-size', 'y-min', 'y-max', 'domain-padding', 'shrink-rate',
    'zero-baseline', 'paused', 'pending-count', 'gutter-width', 'height',
  ]

  private categoryList: readonly string[] | undefined
  private seriesList: readonly ChartSeries[] | undefined

  get categories(): readonly string[] {
    return this.categoryList ?? parseJsonArray(this.getAttribute('categories')).map(item => String(item ?? ''))
  }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }

  get series(): readonly ChartSeries[] { return this.seriesList ?? parseSeries(this.getAttribute('series')) }
  set series(value: readonly ChartSeries[] | undefined) { this.seriesList = value; this.invalidate() }

  /** The attribute is the only owner of the pause, so the button changes it as well. */
  get paused(): boolean { return this.hasAttribute('paused') }
  set paused(value: boolean) { this.toggleAttribute('paused', Boolean(value)) }

  protected override onPausedToggle(paused: boolean) { this.paused = paused }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory) {
    return liveChartView({
      ...this.baseOptions(),
      categories: this.categories,
      series: this.series,
      windowSize: this.numberAttribute('window-size'),
      yMin: this.numberAttribute('y-min'),
      yMax: this.numberAttribute('y-max'),
      domainPadding: this.numberAttribute('domain-padding'),
      shrinkRate: this.numberAttribute('shrink-rate'),
      zeroBaseline: this.hasAttribute('zero-baseline'),
      paused: this.paused,
      pendingCount: this.numberAttribute('pending-count'),
      gutterWidth: this.numberAttribute('gutter-width'),
      height: this.numberAttribute('height'),
    }, id, width, zoom, memory)
  }
}
