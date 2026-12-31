import { interactiveChartView } from '@umstack/core'
import type {
  BarChartLayout,
  ChartComparison,
  ChartMarkedRange,
  ChartTargetLine,
  ChartZoomViewport,
  ComboChartSeries,
  DonutChartItem,
  InteractiveChartLabels,
  InteractiveChartType,
} from '@umstack/core'
import { parseCategories, parseComparison, parseItems, parseRanges, parseSeries, parseTargets } from './chart-attributes.js'
import { UmChartShapeBase, baseShapeAttributes } from './chart-shape-base.js'
import '@umstack/core/css/interactive-chart'

/** Line, bar, area, combo, or donut chart with zoom along the categories and export as a picture or CSV. */
export class UmInteractiveChart extends UmChartShapeBase<InteractiveChartLabels> {
  static observedAttributes = [
    ...baseShapeAttributes,
    'type', 'categories', 'series', 'items', 'layout', 'stacked', 'size', 'hide-total', 'height', 'bar-layout',
    'zero-baseline', 'secondary-zero-baseline', 'primary-axis-label', 'secondary-axis-label',
    'min', 'max', 'secondary-min', 'secondary-max', 'targets', 'ranges', 'comparison', 'hide-legend',
  ]

  private categoryList: readonly string[] | undefined
  private seriesList: readonly ComboChartSeries[] | undefined
  private itemList: readonly DonutChartItem[] | undefined
  private targetList: readonly ChartTargetLine[] | undefined
  private rangeList: readonly ChartMarkedRange[] | undefined
  private comparisonValue: ChartComparison | undefined
  private customSecondaryFormat: ((value: number) => string) | undefined

  /** Properties take precedence over the JSON attributes; `undefined` returns to the attribute. */
  get categories(): readonly string[] { return this.categoryList ?? parseCategories(this.getAttribute('categories')) }
  set categories(value: readonly string[] | undefined) { this.categoryList = value; this.invalidate() }
  get series(): readonly ComboChartSeries[] { return this.seriesList ?? parseSeries(this.getAttribute('series')) }
  set series(value: readonly ComboChartSeries[] | undefined) { this.seriesList = value; this.invalidate() }
  get items(): readonly DonutChartItem[] { return this.itemList ?? parseItems(this.getAttribute('items')) }
  set items(value: readonly DonutChartItem[] | undefined) { this.itemList = value; this.invalidate() }
  get targets(): readonly ChartTargetLine[] | undefined { return this.targetList ?? parseTargets(this.getAttribute('targets')) }
  set targets(value: readonly ChartTargetLine[] | undefined) { this.targetList = value; this.invalidate() }
  get ranges(): readonly ChartMarkedRange[] | undefined { return this.rangeList ?? parseRanges(this.getAttribute('ranges')) }
  set ranges(value: readonly ChartMarkedRange[] | undefined) { this.rangeList = value; this.invalidate() }
  get comparison(): ChartComparison | undefined { return this.comparisonValue ?? parseComparison(this.getAttribute('comparison')) }
  set comparison(value: ChartComparison | undefined) { this.comparisonValue = value; this.invalidate() }
  get formatSecondaryValue() { return this.customSecondaryFormat }
  set formatSecondaryValue(value: ((value: number) => string) | undefined) { this.customSecondaryFormat = value; this.invalidate() }

  protected override createView(id: string, width?: number, zoom?: ChartZoomViewport) {
    return interactiveChartView({
      ...this.baseOptions(),
      type: (this.getAttribute('type') ?? undefined) as InteractiveChartType | undefined,
      categories: this.categories,
      series: this.series,
      items: this.items,
      layout: (this.getAttribute('layout') ?? undefined) as BarChartLayout | undefined,
      stacked: this.hasAttribute('stacked'),
      size: this.numberAttribute('size'),
      hideTotal: this.hasAttribute('hide-total'),
      height: this.numberAttribute('height'),
      barLayout: this.getAttribute('bar-layout') === 'stacked' ? 'stacked' : 'grouped',
      zeroBaseline: this.getAttribute('zero-baseline') !== 'false',
      secondaryZeroBaseline: this.getAttribute('secondary-zero-baseline') !== 'false',
      primaryAxisLabel: this.getAttribute('primary-axis-label') ?? undefined,
      secondaryAxisLabel: this.getAttribute('secondary-axis-label') ?? undefined,
      formatSecondaryValue: this.customSecondaryFormat,
      min: this.numberAttribute('min'),
      max: this.numberAttribute('max'),
      secondaryMin: this.numberAttribute('secondary-min'),
      secondaryMax: this.numberAttribute('secondary-max'),
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hasAttribute('hide-legend'),
    }, id, width, zoom)
  }
}
