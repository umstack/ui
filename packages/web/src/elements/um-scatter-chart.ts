import { scatterChartView } from '@umstack/core'
import type { ChartColor, ChartZoomViewport, ScatterPoint, ScatterSeries } from '@umstack/core'
import { UmChartShapeBase, baseShapeAttributes, parseJsonRecords } from './chart-shape-base.js'
import '@umstack/core/css/scatter-chart'

function parseScatterSeries(raw: string | null): ScatterSeries[] {
  return parseJsonRecords(raw).map(item => ({
    name: String(item.name ?? ''),
    color: item.color as ChartColor | undefined,
    points: Array.isArray(item.points)
      ? item.points.filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null).map((p): ScatterPoint => ({
          x: typeof p.x === 'number' ? p.x : null,
          y: typeof p.y === 'number' ? p.y : null,
          size: typeof p.size === 'number' ? p.size : undefined,
          label: typeof p.label === 'string' ? p.label : undefined,
        }))
      : [],
  }))
}

/** Two-dimensional numeric scatter plot with distinct marker shapes per series and zoom/pan support. */
export class UmScatterChart extends UmChartShapeBase {
  static observedAttributes = [...baseShapeAttributes, 'series', 'x-label', 'y-label', 'x-min', 'x-max', 'y-min', 'y-max', 'height']

  private seriesList: readonly ScatterSeries[] | undefined
  private customFormatX: ((value: number) => string) | undefined
  private customFormatY: ((value: number) => string) | undefined

  get series(): readonly ScatterSeries[] { return this.seriesList ?? parseScatterSeries(this.getAttribute('series')) }
  set series(value: readonly ScatterSeries[] | undefined) { this.seriesList = value; this.invalidate() }
  get formatX() { return this.customFormatX }
  set formatX(value: ((value: number) => string) | undefined) { this.customFormatX = value; this.invalidate() }
  get formatY() { return this.customFormatY }
  set formatY(value: ((value: number) => string) | undefined) { this.customFormatY = value; this.invalidate() }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport) {
    return scatterChartView({
      ...this.baseOptions(),
      series: this.series,
      xLabel: this.getAttribute('x-label') ?? undefined,
      yLabel: this.getAttribute('y-label') ?? undefined,
      xMin: this.numberAttribute('x-min'),
      xMax: this.numberAttribute('x-max'),
      yMin: this.numberAttribute('y-min'),
      yMax: this.numberAttribute('y-max'),
      height: this.numberAttribute('height'),
      formatX: this.customFormatX,
      formatY: this.customFormatY,
    }, id, width, zoom)
  }
}
