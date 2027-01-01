import { areaChartView, barChartView, clamp, comboChartView, donutChartView, isValue, lineChartView, resolveLabels } from './chart.js'
import type {
  BarChartLayout,
  ChartComparison,
  ChartLabels,
  ChartOptions,
  ChartSeries,
  ChartView,
  ComboChartOptions,
  ComboChartSeries,
  DonutChartItem,
} from './chart.js'
import type { ChartCsvData, ChartCsvValue } from './chart-export.js'
import { chartControls, resolveShapeLabels, shapeLocale } from './chart-shapes-base.js'
import type { ChartControlLabels, ChartExportOptions, ChartShapeView, ChartZoomableOptions } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed, zoomVisibleDomain, zoomVisibleItems } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'

export type InteractiveChartType = 'line' | 'bar' | 'area' | 'combo' | 'donut'

/** Every string of the chart and of its controls. */
export type InteractiveChartLabels = ChartLabels & ChartControlLabels

/**
 * The options of `LineChart`, `BarChart`, `AreaChart`, `ComboChart`, and `DonutChart` behind one `type`,
 * with zoom and export. Options that a type does not know have no effect.
 */
export interface InteractiveChartOptions
  extends Omit<ComboChartOptions, 'labels' | 'categories' | 'series'>, ChartExportOptions, ChartZoomableOptions {
  /** Kind of chart. Defaults to `'line'`. A donut can be exported, but it does not zoom. */
  type?: InteractiveChartType
  labels?: Partial<InteractiveChartLabels>
  /** Names along the axis of every type except `donut`. */
  categories?: readonly string[]
  /** Values per category. `type` and `axis` of a series count in a `combo` chart only. */
  series?: readonly ComboChartSeries[]
  /** Slices of a `donut`. */
  items?: readonly DonutChartItem[]
  /** Layout of a `bar` chart: `grouped` (default), `stacked`, or `percent`. */
  layout?: BarChartLayout
  /** Stack the series of an `area` chart. */
  stacked?: boolean
  /** Diameter of a `donut` in pixels, 240 by default. */
  size?: number
  /** Hide the total in the center of a `donut`. */
  hideTotal?: boolean
}

type Draw = (options: InteractiveChartOptions, width?: number) => ChartView

const viewOf = (type: InteractiveChartType, id: string): Draw => (options, width) => {
  const { labels, categories = [], series = [], items = [], ...given } = options as InteractiveChartOptions & Pick<ChartOptions, 'labels'>
  const rest = { ...given, locale: shapeLocale(given) }
  const cartesian = { ...rest, labels, categories, series }
  switch (type) {
    case 'donut': return donutChartView({ ...rest, labels, items }, id)
    case 'bar': return barChartView(cartesian, id, width)
    case 'area': return areaChartView(cartesian, id, width)
    case 'combo': return comboChartView(cartesian, id, width)
    default: return lineChartView(cartesian, id, width)
  }
}

const lowest = (...values: (number | undefined)[]) => {
  const known = values.filter(isValue)
  return known.length ? Math.min(...known) : undefined
}
const highest = (...values: (number | undefined)[]) => {
  const known = values.filter(isValue)
  return known.length ? Math.max(...known) : undefined
}

/** Line, bar, area, combo, and donut charts that zoom and move along their categories and export their data. */
export function interactiveChartView(
  options: InteractiveChartOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const type: InteractiveChartType = options.type && ['bar', 'area', 'combo', 'donut'].includes(options.type) ? options.type : 'line'
  const labels: InteractiveChartLabels = {
    ...resolveShapeLabels({ i18n: options.i18n }),
    ...resolveLabels(options as ChartOptions),
  }
  const draw = viewOf(type, id)
  // Names, table, legend, and reading order always describe the whole chart.
  const whole = draw(options, measuredWidth)
  const { plot, count } = whole

  let part = whole
  let start = 0
  let end = count
  if (plot && options.zoomable && isZoomed(zoom) && count > 1) {
    if (plot.band) [start, end] = zoomVisibleItems(count, zoom.x, zoom.scaleX)
    else {
      const [from, to] = zoomVisibleDomain(0, count - 1, zoom.x, zoom.scaleX)
      // The scale of a third is not exact, and a slip of the last digit must not add a category.
      start = clamp(Math.floor(Number(from.toFixed(6))), 0, count - 2)
      end = clamp(Math.ceil(Number(to.toFixed(6))) + 1, start + 2, count)
    }
    part = draw(sliceOptions(options, whole, start, end), measuredWidth)
    // Only gaps are left here. The axis stays, so that the reader does not lose the place.
    if (!part.plot) part = { ...whole, marks: [], axis: [], empty: labels.missing }
  }

  return {
    type: whole.type,
    label: whole.label,
    description: whole.description,
    hideLabel: whole.hideLabel,
    titleId: whole.titleId,
    descriptionId: whole.descriptionId,
    imageLabel: whole.imageLabel,
    exploreLabel: whole.exploreLabel,
    tableLabel: whole.tableLabel,
    imageHidden: false,
    explorable: true,
    ...chartControls(options, labels, type, type === 'donut' ? undefined : 'x'),
    width: whole.width,
    height: whole.height,
    viewBox: `0 0 ${whole.width} ${whole.height}`,
    patterns: whole.patterns,
    grid: part.grid,
    axis: part.axis,
    marks: part.marks,
    shapeLabels: [],
    legend: whole.legend,
    center: whole.center,
    empty: part.empty,
    table: whole.table,
    csv: type === 'donut' ? donutCsv(options.items ?? [], labels) : seriesCsv(options, whole, labels),
    zoomArea: plot && { left: plot.left, top: plot.top, right: plot.right, bottom: plot.bottom },
    position: plot && (index => ({ x: plot.band ? (index + 0.5) / count : index / (count - 1), y: 0.5 })),
    isShown: index => index >= start && index < end,
    count,
    lastIndex: whole.lastIndex,
    point: requested => {
      const index = clamp(requested, 0, whole.lastIndex)
      return part.plot && index >= start && index < end ? part.point(index - start) : whole.point(index)
    },
    indexAt: (x, y) => {
      const index = part.indexAt(x, y)
      return typeof index === 'number' ? index + start : index
    },
  }
}

/** The same chart with the visible categories only. The value axes keep the range of all values. */
function sliceOptions(options: InteractiveChartOptions, whole: ChartView, start: number, end: number): InteractiveChartOptions {
  const { plot, count } = whole
  const names = Array.from({ length: count }, (_, index) => options.categories?.[index] ?? String(index + 1)).slice(start, end)
  const cut = <Series extends ChartSeries>(series: readonly Series[]) => series.map(item => ({
    ...item, values: names.map((_, index) => item.values[start + index]),
  }))
  const { comparison } = options
  return {
    ...options,
    categories: names,
    series: cut(options.series ?? []),
    comparison: comparison && {
      ...comparison,
      series: cut(comparison.series ?? []),
      categories: comparison.categories?.slice(start, end),
    },
    min: lowest(options.min, plot?.min),
    max: highest(options.max, plot?.max),
    secondaryMin: lowest(options.secondaryMin, plot?.secondaryMin),
    secondaryMax: highest(options.secondaryMax, plot?.secondaryMax),
  }
}

function seriesCsv(options: InteractiveChartOptions, { count, table }: ChartView, labels: InteractiveChartLabels): ChartCsvData | undefined {
  if (!table) return undefined
  const series = options.series ?? []
  const comparison: ChartComparison | undefined = options.comparison?.series?.length ? options.comparison : undefined
  const length = Math.max(count, table.rows.length)
  // The table names every column already, with the axis of a combo chart and the previous period.
  let column = 1
  const columns = [labels.category, ...(comparison?.categories ? [comparison.label || labels.previousPeriod] : [])]
  const values: (readonly ChartCsvValue[])[] = []
  series.forEach((item, index) => {
    columns.push(table.columns[column++]!)
    values.push(item.values)
    const previous = comparison?.series[index]
    if (!previous) return
    columns.push(table.columns[column]!)
    values.push(previous.values)
    // The column after it holds the change, which a spreadsheet calculates from the raw numbers.
    column += 2
  })
  return {
    columns,
    rows: Array.from({ length }, (_, index) => [
      options.categories?.[index] ?? String(index + 1),
      ...(comparison?.categories ? [comparison.categories[index]] : []),
      ...values.map(list => list[index]),
    ]),
  }
}

function donutCsv(items: readonly DonutChartItem[], labels: InteractiveChartLabels): ChartCsvData | undefined {
  if (!items.length) return undefined
  const total = items.reduce((sum, { value }) => sum + (isValue(value) && value > 0 ? value : 0), 0)
  return {
    columns: [labels.category, labels.value, labels.share],
    rows: items.map(({ label, value }) => [label, value, isValue(value) && value >= 0 && total > 0 ? value / total : null]),
  }
}
