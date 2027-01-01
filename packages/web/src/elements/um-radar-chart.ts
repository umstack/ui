import { radarChartView } from '@umstack/core'
import type { ChartSeries, RadarChartLabels } from '@umstack/core'
import { parseCategories, parseSeries } from './chart-attributes.js'
import { UmChartShapeBase, baseShapeAttributes } from './chart-shape-base.js'
import '@umstack/core/css/radar-chart'

/** Radar chart that compares a few series over the same categories, one spoke for each category. */
export class UmRadarChart extends UmChartShapeBase<RadarChartLabels> {
  static observedAttributes = [...baseShapeAttributes, 'categories', 'series', 'min', 'max', 'hide-area', 'height']

  private categoryList: readonly string[] | undefined
  private seriesList: readonly ChartSeries[] | undefined

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get categories(): readonly string[] { return this.categoryList ?? parseCategories(this.getAttribute('categories')) }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }
  get series(): readonly ChartSeries[] { return this.seriesList ?? parseSeries(this.getAttribute('series')) }
  set series(value: readonly ChartSeries[] | undefined) { this.seriesList = value; this.invalidate() }

  protected override createView(id: string, width?: number) {
    return radarChartView({
      ...this.baseOptions(),
      categories: this.categories,
      series: this.series,
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      hideArea: this.hasAttribute('hide-area'),
      height: this.numberAttribute('height'),
    }, id, width)
  }
}
