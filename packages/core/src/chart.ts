import type { I18nContextValue } from './i18n/context.js'
import { decimalPlaces } from './number-input.js'

/** Palette slot (`--um-chart-1` to `--um-chart-8`). Set it to keep a series' color when others are filtered out. */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type ChartValue = number | null | undefined
export type BarChartLayout = 'grouped' | 'stacked' | 'percent'
export type ChartAxis = 'primary' | 'secondary'

export interface ChartSummary {
  type: 'line' | 'bar' | 'area' | 'combo' | 'donut' | 'sparkline' | 'heatmap' | 'calendar'
  /** Number of plotted series, or rows of a heatmap; 1 for a donut, sparkline, and calendar. */
  series: number
  /** Number of categories, donut items, sparkline values, heatmap columns, or calendar days. */
  points: number
  /** Formatted extremes; absent without values and in a donut. */
  min?: string
  max?: string
  /** Formatted extremes of a combo chart's secondary axis, when present. */
  secondaryMin?: string
  secondaryMax?: string
  /** Name of the primary / secondary axis when both are active. */
  primaryAxisLabel?: string
  secondaryAxisLabel?: string
  /** Formatted total of a donut that shows it. */
  total?: string
  /** Sparkline values, heatmap cells, or calendar days without data. */
  missing?: number
  /** Formatted first and last known value of a sparkline, or first and last day of a calendar. */
  first?: string
  last?: string
}

/** Every string a chart adds on its own. Override them to localize it. */
export interface ChartLabels {
  dataTable: string
  empty: string
  missing: string
  category: string
  value: string
  share: string
  total: string
  explore: string
  /** Header of the day column in a calendar's data table. */
  date: string
  /** Default label for the previous period when `comparison.label` is omitted. */
  previousPeriod: string
  /** Label for the difference between current and previous period values. */
  change: string
  /** Fallback label for the primary (left) axis in a dual-axis combo chart. */
  primaryAxis: string
  /** Fallback label for the secondary (right) axis in a dual-axis combo chart. */
  secondaryAxis: string
  /** Title combining current and previous category names in a comparison chart. */
  compareTitle: (current: string, previous: string) => string
  /** Legend text of a color step or marked range that covers several values. */
  range: (from: string, to: string) => string
  summary: (summary: ChartSummary) => string
}

export interface ChartOptions {
  /** Accessible name and visible title. */
  label: string
  description?: string
  /** Hide the title and description visually, for example when a card heading already shows them. */
  hideLabel?: boolean
  /** Number locale. Defaults to the language of the localization provider or the page, and to English without them. */
  locale?: string
  /** Replaces the default number format for values and axis ticks. */
  formatValue?: (value: number) => string
  labels?: Partial<ChartLabels>
  i18n?: I18nContextValue
}

export interface ChartSeries {
  name: string
  /** One value per category. `null`, `undefined`, and non-finite numbers are gaps. */
  values: readonly ChartValue[]
  color?: ChartColor
}

/** Horizontal reference line named in the legend, readout, and data table. */
export interface ChartTargetLine {
  label: string
  /** Numeric value on the value axis (or 0..1 fraction in 100%-stacked bars). */
  value: number
  /** Axis this target belongs to in a combo chart. Defaults to `'primary'`. */
  axis?: ChartAxis
  color?: ChartColor
}

/** Shaded band on the value axis named in the legend, readout, and data table. */
export interface ChartMarkedRange {
  label: string
  /** Bounds on the value axis (`from` and `to` may be in either order). */
  from: number
  to: number
  /** Axis this range belongs to in a combo chart. Defaults to `'primary'`. */
  axis?: ChartAxis
  color?: ChartColor
}

/** Previous-period series aligned by position to show period-over-period change. */
export interface ChartComparison {
  /** Name of the previous period (e.g. `"Last year"`). Defaults to `labels.previousPeriod`. */
  label?: string
  /** Previous-period series aligned by index with `series` and `categories`. */
  series: readonly ChartSeries[]
  /** Optional previous-period category labels aligned by position with `categories`. */
  categories?: readonly string[]
}

export interface CartesianChartOptions extends ChartOptions {
  categories: readonly string[]
  series: readonly ChartSeries[]
  /** Height in pixels, 280 by default. The width follows the container. */
  height?: number
  /** Optional explicit lower bound of the value axis (data outside it widens the scale). */
  min?: number
  /** Optional explicit upper bound of the value axis (data outside it widens the scale). */
  max?: number
  /** Target lines named in the legend, readout, and data table. */
  targets?: readonly ChartTargetLine[]
  /** Marked value ranges named in the legend, readout, and data table. */
  ranges?: readonly ChartMarkedRange[]
  /** Previous-period data aligned by position, with differences in the readout and table. */
  comparison?: ChartComparison
  /** Hide the chart's own legend, for example inside `SmallMultiples` with a shared legend. */
  hideLegend?: boolean
}

export interface LineChartOptions extends CartesianChartOptions {
  /** Start the value axis at zero (default). Set `false` to fit the axis to the data. */
  zeroBaseline?: boolean
}

export interface BarChartOptions extends CartesianChartOptions {
  /** `grouped` (default), `stacked` (diverging around zero), or `percent` (100%-stacked positive shares). */
  layout?: BarChartLayout
}

export interface AreaChartOptions extends CartesianChartOptions {
  /** Stack series cumulatively around zero. Defaults to `false` (single/overlapping areas). */
  stacked?: boolean
  /** Start the value axis at zero (default). Ignored when `stacked` is `true`. */
  zeroBaseline?: boolean
}

export interface ComboChartSeries extends ChartSeries {
  /** Mark type for this series. Defaults to `'bar'`. */
  type?: 'bar' | 'line'
  /** Value axis this series plots against. Defaults to `'primary'`. */
  axis?: ChartAxis
}

export interface ComboChartOptions extends Omit<CartesianChartOptions, 'series'> {
  series: readonly ComboChartSeries[]
  /** Bar layout for bar series in the combo chart. Defaults to `'grouped'`. */
  barLayout?: 'grouped' | 'stacked'
  /** Start the primary value axis at zero (default). Bars always include zero on their axis. */
  zeroBaseline?: boolean
  /** Start the secondary value axis at zero (default). Bars always include zero on their axis. */
  secondaryZeroBaseline?: boolean
  /** Visible title for the primary (left) axis. Shown when set or when a secondary axis is active. */
  primaryAxisLabel?: string
  /** Visible title for the secondary (right) axis. Always labelled when any series uses `axis: 'secondary'`. */
  secondaryAxisLabel?: string
  /** Formatter for secondary-axis values and ticks. Falls back to `formatValue` or locale formatting. */
  formatSecondaryValue?: (value: number) => string
  /** Explicit lower bound of the secondary value axis. */
  secondaryMin?: number
  /** Explicit upper bound of the secondary value axis. */
  secondaryMax?: number
}

export interface SmallMultiplesPanel {
  /** Stable identifier for the panel. */
  key?: string
  /** Panel title. */
  label: string
  description?: string
  series: readonly ChartSeries[]
  targets?: readonly ChartTargetLine[]
  ranges?: readonly ChartMarkedRange[]
  comparison?: ChartComparison
}

export interface SmallMultiplesOptions extends ChartOptions {
  /** Chart type for every panel. Defaults to `'line'`. */
  type?: 'line' | 'bar' | 'area'
  categories: readonly string[]
  panels: readonly SmallMultiplesPanel[]
  /** Bar layout when `type === 'bar'`. */
  layout?: BarChartLayout
  /** Stack area series when `type === 'area'`. */
  stacked?: boolean
  /** Fit the shared value axis to the data for line or non-stacked area charts. Defaults to `true`. */
  zeroBaseline?: boolean
  /** Height of each panel in pixels, 180 by default. */
  height?: number
  /** Minimum width of each panel in pixels for responsive grid columns, 240 by default. */
  minPanelWidth?: number
  /** Optional explicit shared lower bound. Data outside it widens the shared scale. */
  min?: number
  /** Optional explicit shared upper bound. Data outside it widens the shared scale. */
  max?: number
  /** Shared target lines drawn on every panel. */
  targets?: readonly ChartTargetLine[]
  /** Shared marked ranges drawn on every panel. */
  ranges?: readonly ChartMarkedRange[]
}

export interface SmallMultiplesView {
  label: string
  description?: string
  hideLabel: boolean
  titleId: string
  descriptionId: string
  /** Unified value-axis domain across all panels, or undefined if no panel has values. */
  domain?: { min: number; max: number }
  /** Shared legend when all panels share the same series; empty otherwise. */
  legend: ChartKey[]
  /** Patterns referenced by the shared legend. */
  patterns: ChartPattern[]
  /** Message without any panel. A panel without values shows its own, and keeps its place and focus. */
  empty?: string
  minPanelWidth: number
  /** Ready-to-mount panel descriptors sharing one scale. */
  panels: {
    key: string
    create: (panelId: string, width?: number) => ChartView
  }[]
}

export interface DonutChartItem {
  label: string
  /** Only positive values take a share of the ring; every value stays in the legend and table. */
  value: ChartValue
  color?: ChartColor
}

export interface DonutChartOptions extends ChartOptions {
  items: readonly DonutChartItem[]
  /** Diameter in pixels, 240 by default. */
  size?: number
  /** Hide the total in the center, for example when the values are not meant to be added up. */
  hideTotal?: boolean
}

export interface ChartMark {
  key: string
  kind:
    | 'line'
    | 'marker'
    | 'bar'
    | 'area'
    | 'slice'
    | 'texture'
    | 'dot'
    | 'cell'
    | 'zero'
    | 'missing'
    | 'outline'
    | 'target'
    | 'range'
    | 'comparison-line'
    | 'comparison-marker'
    | 'comparison-bar'
  /** `data-color` value: the palette slot, `other` past the eighth series, `target`, or `range`. */
  color: string
  d: string
  /** Reference to a texture pattern; other marks are painted by CSS. */
  fill?: string
  /** `data-level` value of a heatmap cell: 1 (lightest) to 6 (full color). */
  level?: number
}

export interface ChartPattern { id: string; size: number; d: string }
export interface ChartText {
  key: string
  x: number
  y: number
  text: string
  anchor: 'start' | 'middle' | 'end'
  role?: 'title'
}
/** A key symbol (16×16) with its name, used by the legend and the value tooltip. */
export interface ChartKey { key: string; label: string; value?: string; marks: ChartMark[] }
export interface ChartTable {
  caption: string
  columns: string[]
  rows: { key: string; header: string; cells: string[] }[]
}

/** What to show for the category or slice being explored. */
export interface ChartPoint {
  /** Spoken by the range input that moves between points. */
  valueText: string
  title: string
  rows: ChartKey[]
  /** Crosshair, column highlight, or slice outline. */
  highlight: string
  /** Enlarged markers drawn above the series. */
  marks: ChartMark[]
  /** Tooltip position in the plot. */
  left: string
  top: string
  side: 'start' | 'end' | 'center'
}

/** Complete, framework-independent description of a rendered chart. */
export interface ChartView {
  type: ChartSummary['type']
  label: string
  description?: string
  hideLabel: boolean
  titleId: string
  descriptionId: string
  /** Accessible name of the drawing. */
  imageLabel: string
  /** Accessible name of the range input that moves between points. */
  exploreLabel: string
  width: number
  height: number
  patterns: ChartPattern[]
  grid: { key: string; d: string; baseline: boolean }[]
  axis: ChartText[]
  marks: ChartMark[]
  legend: ChartKey[]
  center?: { label: string; value: string }
  empty?: string
  tableLabel: string
  table?: ChartTable
  /** Number of points to explore; 0 without any value. */
  count: number
  /** Maximum of the range input, which stays rendered without values so that it never drops the focus. */
  lastIndex: number
  /** Describe a point. The index is clamped, so it stays usable when the data shrinks. */
  point: (index: number) => ChartPoint
  /** Point under a position in view-box coordinates. `null` keeps the current one (a donut's hole, where it is described). */
  indexAt: (x: number, y: number) => number | null | undefined
  /** Point that a key leads to in a two-dimensional drawing. `undefined` leaves the key to the range input. */
  move?: (index: number, key: string, toEdge: boolean) => number | undefined
  /** Where a chart over categories draws its values. A zoomed chart needs it to keep the same value axis. */
  plot?: ChartPlotArea
}

export interface ChartPlotArea {
  left: number
  top: number
  right: number
  bottom: number
  /** Whether a category takes a band, as under columns, and not a single position, as on a line. */
  band: boolean
  /** Lowest and highest plotted value of each axis, without target lines and ranges. */
  min: number
  max: number
  secondaryMin?: number
  secondaryMax?: number
}

const defaultLabels: ChartLabels = {
  dataTable: 'Data table',
  empty: 'No data to display',
  missing: 'No data',
  category: 'Category',
  value: 'Value',
  share: 'Share',
  total: 'Total',
  explore: 'Explore values',
  date: 'Date',
  previousPeriod: 'Previous period',
  change: 'Change',
  primaryAxis: 'Primary axis',
  secondaryAxis: 'Secondary axis',
  compareTitle: (current, previous) => `${current} vs ${previous}`,
  // Spaces keep a minus apart from the dash.
  range: (from, to) => (/^[-−]/.test(from) || /^[-−]/.test(to) ? `${from} – ${to}` : `${from}–${to}`),
  summary: ({ type, series, points, min, max, secondaryMin, secondaryMax, primaryAxisLabel, secondaryAxisLabel, total, missing, first, last }) => {
    const count = (value: number, noun: string, plural: string) => `${value} ${value === 1 ? noun : plural}`
    const values = min === undefined ? '' : `, values from ${min} to ${max}`
    const gaps = (noun: string, plural: string) => (missing ? `, ${count(missing, noun, plural)} without data` : '')
    if (type === 'sparkline') {
      return `Trend of ${count(points, 'value', 'values')}${
        min === undefined ? '' : ` from ${min} to ${max}, first ${first}, last ${last}`}${gaps('value', 'values')}`
    }
    if (type === 'heatmap') {
      return `Heatmap with ${count(series, 'row', 'rows')} and ${count(points, 'column', 'columns')}${values}${gaps('cell', 'cells')}`
    }
    if (type === 'calendar') {
      return `Calendar heatmap${first === undefined ? '' : ` from ${first} to ${last}`}${values}${gaps('day', 'days')}`
    }
    if (type === 'donut') {
      return `Donut chart with ${count(points, 'item', 'items')}${total === undefined ? '' : `, total ${total}`}`
    }
    if (type === 'combo') {
      const primary = min === undefined ? ''
        : primaryAxisLabel ? `, ${primaryAxisLabel} from ${min} to ${max}` : values
      const secondary = secondaryMin === undefined ? ''
        : `, ${secondaryAxisLabel ?? 'secondary axis'} from ${secondaryMin} to ${secondaryMax}`
      return `Combo chart with ${count(series, 'series', 'series')} and ${count(points, 'category', 'categories')}${primary}${secondary}`
    }
    const kind = type === 'line' ? 'Line' : type === 'area' ? 'Area' : 'Bar'
    return `${kind} chart with ${count(series, 'series', 'series')} and ${count(points, 'category', 'categories')}${values}`
  },
}

const DEFAULT_WIDTH = 640
const GLYPH_WIDTH = 6.6
const KEY_CENTER = 8

export const isValue = (value: ChartValue): value is number => typeof value === 'number' && Number.isFinite(value)
export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
/** Two decimals keep server and browser markup identical and paths short. `+ 0` drops negative zero. */
export const round = (value: number) => Math.round(value * 100) / 100 + 0
export const dimension = (value: number | undefined, fallback: number, min: number) =>
  value !== undefined && Number.isFinite(value) && value > 0 ? Math.max(value, min) : fallback

/** Palette slot of a chart with a single color. */
export const singleColor = (color: ChartColor | undefined) =>
  (Number.isInteger(color) && color! >= 1 && color! <= 8 ? String(color) : '1')

const optionalColor = (color: ChartColor | undefined, fallback: string) =>
  (Number.isInteger(color) && color! >= 1 && color! <= 8 ? String(color) : fallback)

// ── Text ───────────────────────────────────────────────────

/** Estimated width at 12px. The server cannot measure text, and both renders must agree. */
export function textWidth(text: string): number {
  let width = 0
  for (const character of text) width += character.codePointAt(0)! >= 0x2e80 ? 12 : GLYPH_WIDTH
  return width
}

export function truncate(text: string, width: number): string {
  if (textWidth(text) <= width) return text
  let used = GLYPH_WIDTH
  let result = ''
  for (const character of text) {
    used += textWidth(character)
    if (used > width) break
    result += character
  }
  return `${result.trimEnd()}…`
}

// ── Scale ──────────────────────────────────────────────────

/** Round axis values around the data. `step` is 0 when only the bounds are usable. */
export function chartTicks(min: number, max: number, target: number): { values: number[]; step: number } {
  let low = Math.min(min, max)
  let high = Math.max(min, max)
  if (low === high) {
    // One distinct value: open the axis around it, or from zero up.
    const room = Math.abs(low) / 2
    low -= room
    high += room || 1
  }
  const raw = (high - low) / Math.max(1, target)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const ratio = raw / magnitude
  const step = Number(((ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 2.5 ? 2.5 : ratio <= 5 ? 5 : 10) * magnitude).toPrecision(3))
  const first = Math.floor(low / step)
  const last = Math.ceil(high / step)
  const count = last - first
  const values = count > 0 && count <= 50
    ? Array.from({ length: count + 1 }, (_, index) => Number(((first + index) * step).toPrecision(12)) + 0)
    : []
  const start = values[0] ?? NaN
  const end = values.at(-1) ?? NaN
  // Extreme spans overflow, underflow, or lose their digits here; then the bounds are the only labels.
  if (!(start <= low && end >= high && Number.isFinite(start) && Number.isFinite(end))) return { values: [low + 0, high + 0], step: 0 }
  return { values, step }
}

export function numberFormats(options: Pick<ChartOptions, 'locale' | 'formatValue' | 'i18n'>) {
  const locale = options.locale || options.i18n?.locale || 'en-US'
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
  const signedPercent = new Intl.NumberFormat(locale, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1 })
  const percentTick = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })
  if (options.formatValue) {
    const custom = options.formatValue
    return {
      value: custom,
      signed: (number: number) => {
        if (number === 0) return custom(0)
        if (number > 0) return `+${custom(number)}`
        const formatted = custom(number)
        return /^[-−]/.test(formatted) ? formatted : `-${custom(Math.abs(number))}`
      },
      percent: (share: number) => percent.format(share),
      signedPercent: (share: number) => signedPercent.format(share),
      percentTick: (share: number) => percentTick.format(share),
      tick: () => custom,
    }
  }
  const value = new Intl.NumberFormat(locale, { maximumSignificantDigits: 15 })
  const signed = new Intl.NumberFormat(locale, { signDisplay: 'exceptZero', maximumSignificantDigits: 15 })
  return {
    value: (number: number) => value.format(number),
    signed: (number: number) => signed.format(number),
    percent: (share: number) => percent.format(share),
    signedPercent: (share: number) => signedPercent.format(share),
    percentTick: (share: number) => percentTick.format(share),
    tick: (ticks: { values: number[]; step: number }) => {
      const largest = Math.max(...ticks.values.map(Math.abs))
      const compact = largest >= 10_000
      const unit = compact ? 1000 ** Math.min(4, Math.floor(Math.log10(largest) / 3)) : 1
      const format = new Intl.NumberFormat(locale, {
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: ticks.step ? Math.min(20, decimalPlaces(Number((ticks.step / unit).toPrecision(3)))) : 3,
      })
      return (number: number) => format.format(number)
    },
  }
}

export type ChartNumberFormats = ReturnType<typeof numberFormats>

/** Value axis ticks, labels, and pixel projection. Composable for cartesian and future chart views. */
export interface ValueScale {
  ticks: { values: number[]; step: number }
  labels: string[]
  low: number
  high: number
  y: (value: number) => number
  baseline: number
}

export interface ValueScaleOptions {
  min: number
  max: number
  hasValues: boolean
  top: number
  bottom: number
  maxLabelWidth: number
  zeroBaseline: boolean
  formats: ChartNumberFormats
  explicitMin?: number
  explicitMax?: number
  fixedPercent?: boolean
}

/** Build a value scale with rounded ticks, formatted labels, and finite projection. */
export function createValueScale({
  min, max, hasValues, top, bottom, maxLabelWidth, zeroBaseline, formats, explicitMin, explicitMax, fixedPercent,
}: ValueScaleOptions): ValueScale {
  const target = clamp(Math.floor((bottom - top) / 48), 2, 8)
  let ticks: { values: number[]; step: number }
  let labels: string[]
  if (fixedPercent) {
    const values = target <= 4 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1]
    ticks = { values, step: values[1]! }
    labels = values.map(value => truncate(formats.percentTick(value), maxLabelWidth))
  } else {
    let lowBound = hasValues ? (zeroBaseline ? Math.min(0, min) : min) : 0
    let highBound = hasValues ? (zeroBaseline ? Math.max(0, max) : max) : 1
    if (hasValues && isValue(explicitMin)) lowBound = Math.min(lowBound, explicitMin)
    if (hasValues && isValue(explicitMax)) highBound = Math.max(highBound, explicitMax)
    ticks = chartTicks(lowBound, highBound, target)
    const formatTick = formats.tick(ticks)
    labels = ticks.values.map(value => truncate(formatTick(value), maxLabelWidth))
  }
  const low = ticks.values[0]!
  const high = ticks.values.at(-1)!
  // Halving first keeps an extreme span finite.
  const scale = Number.isFinite(high - low) ? 1 : 0.5
  const span = high * scale - low * scale
  const y = (value: number) => (span > 0 ? bottom - ((value * scale - low * scale) / span) * (bottom - top) : bottom)
  return { ticks, labels, low, high, y, baseline: y(clamp(0, low, high)) }
}

// ── Stacking ───────────────────────────────────────────────

/** One series' vertical span at a single category in a stacked chart. */
export interface StackSegment {
  /** Lower bound in value units (or 0..1 share in `'percent'` mode). */
  start: number
  /** Upper bound in value units (or 0..1 share in `'percent'` mode). */
  end: number
  /** Original finite value of this series at this category. */
  value: number
  /** Share of positive total in `'percent'` mode (`0..1`). Absent in `'stacked'` mode. */
  share?: number
  /** True when the segment has a non-zero height and should draw a bar. */
  visible: boolean
  /** True for the outermost positive or negative segment at this category (rounded outer corners). */
  outer: boolean
}

export interface StackResult {
  /** `segments[rowIndex][categoryIndex]` */
  segments: (StackSegment | undefined)[][]
  /** Sum of finite values (`'stacked'`) or of positive values (`'percent'`) per category, unless it is too large for a number. */
  totals: (number | undefined)[]
  /** Stack extremes across all categories. */
  min: number
  max: number
  hasValues: boolean
}

/**
 * Stack ordered series across categories.
 * - `'stacked'`: positive values stack upward from 0, negative values stack downward from 0 (diverging).
 *   Missing values are omitted (contribute 0). Zero keeps a zero-height point (`visible: false`) for area continuity,
 *   on the negative side when its series has only negative values besides.
 * - `'percent'`: only positive values take a share of the 100% stack (matching `DonutChart`).
 *   Negative and missing values produce no segment and no share; zero produces no visible bar with `share: 0`
 *   when the category has positive values.
 */
export function stackSeries(
  rows: readonly { values: readonly (number | undefined)[] }[],
  count: number,
  mode: 'stacked' | 'percent',
): StackResult {
  const segments: (StackSegment | undefined)[][] = rows.map(() => Array.from({ length: count }))
  const totals: (number | undefined)[] = Array.from({ length: count })
  let min = 0
  let max = 0
  let hasValues = false

  if (mode === 'percent') {
    for (let index = 0; index < count; index++) {
      let largest = 0
      for (const row of rows) {
        const value = row.values[index]
        if (value !== undefined && value > largest) largest = value
      }
      if (!(largest > 0)) continue
      let scaledTotal = 0
      let rawTotal = 0
      for (const row of rows) {
        const value = row.values[index]
        if (value !== undefined && value > 0) {
          scaledTotal += value / largest
          rawTotal += value
        }
      }
      if (!(scaledTotal > 0)) continue
      hasValues = true
      totals[index] = Number.isFinite(rawTotal) ? rawTotal : undefined
      let pos = 0
      let lastPositive: StackSegment | undefined
      rows.forEach((row, rowIndex) => {
        const value = row.values[index]
        if (value === undefined || value < 0) return
        if (value === 0) {
          segments[rowIndex]![index] = { start: pos, end: pos, value: 0, share: 0, visible: false, outer: false }
          return
        }
        const share = value / largest / scaledTotal
        const start = pos
        const end = Math.min(1, pos + share)
        pos = end
        const segment: StackSegment = { start, end, value, share, visible: true, outer: false }
        segments[rowIndex]![index] = segment
        lastPositive = segment
      })
      if (lastPositive) {
        lastPositive.end = 1
        lastPositive.outer = true
      }
    }
    return { segments, totals, min: 0, max: hasValues ? 1 : 0, hasValues }
  }

  // An area of a negative series that touches zero must not jump to the top of the positive stack.
  const belowZero = rows.map(({ values }) => values.some(value => value! < 0) && !values.some(value => value! > 0))
  // A sum past the largest number stops there, which keeps the drawing finite.
  const extend = (from: number, by: number) => clamp(from + by, -Number.MAX_VALUE, Number.MAX_VALUE)

  for (let index = 0; index < count; index++) {
    let pos = 0
    let neg = 0
    let sum = 0
    let seen = false
    let lastPositive: StackSegment | undefined
    let lastNegative: StackSegment | undefined
    rows.forEach((row, rowIndex) => {
      const value = row.values[index]
      if (value === undefined) return
      seen = true
      hasValues = true
      sum += value
      if (value > 0) {
        const start = pos
        const end = extend(pos, value)
        pos = end
        const segment: StackSegment = { start, end, value, visible: true, outer: false }
        segments[rowIndex]![index] = segment
        lastPositive = segment
      } else if (value < 0) {
        const start = neg
        const end = extend(neg, value)
        neg = end
        const segment: StackSegment = { start, end, value, visible: true, outer: false }
        segments[rowIndex]![index] = segment
        lastNegative = segment
      } else {
        const at = belowZero[rowIndex] ? neg : pos
        segments[rowIndex]![index] = { start: at, end: at, value: 0, visible: false, outer: false }
      }
    })
    if (lastPositive) lastPositive.outer = true
    if (lastNegative) lastNegative.outer = true
    if (seen) {
      totals[index] = Number.isFinite(sum) ? sum : undefined
      min = Math.min(min, neg)
      max = Math.max(max, pos)
    }
  }
  return { segments, totals, min, max, hasValues }
}

// ── Period comparison ──────────────────────────────────────

export interface ChartComparisonDelta {
  diff: number
  percent?: number
  text: string
}

/** Signed absolute and relative difference between a current and previous value. */
export function compareValue(
  current: number | undefined,
  previous: number | undefined,
  formats: Pick<ChartNumberFormats, 'signed' | 'signedPercent'>,
): ChartComparisonDelta | undefined {
  if (current === undefined || previous === undefined) return undefined
  const diff = current - previous
  if (!Number.isFinite(diff)) return undefined
  const percent = previous !== 0 ? diff / Math.abs(previous) : undefined
  const finitePercent = percent !== undefined && Number.isFinite(percent) ? percent : undefined
  const signedDiff = formats.signed(diff)
  return {
    diff,
    percent: finitePercent,
    text: finitePercent !== undefined ? `${signedDiff} (${formats.signedPercent(finitePercent)})` : signedDiff,
  }
}

// ── Identity: color, marker shape, and texture ─────────────

/** Unit polygons, so that a series is recognizable without its color. The first shape is a circle. */
const markerShapes: (readonly (readonly [number, number])[])[] = [
  [],
  [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]],
  [[0, -1.15], [1.1, 0.85], [-1.1, 0.85]],
  [[0, -1.25], [1.25, 0], [0, 1.25], [-1.25, 0]],
  [[-1.1, -0.85], [1.1, -0.85], [0, 1.15]],
  [[-0.4, -1.2], [0.4, -1.2], [0.4, -0.4], [1.2, -0.4], [1.2, 0.4], [0.4, 0.4], [0.4, 1.2], [-0.4, 1.2], [-0.4, 0.4], [-1.2, 0.4], [-1.2, -0.4], [-0.4, -0.4]],
  [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]],
  [[-1.25, 0], [-0.6, -1.1], [0.6, -1.1], [1.25, 0], [0.6, 1.1], [-0.6, 1.1]],
]

/** Shapes 0 to 7 are solid; 8 to 15 repeat them hollow, with an inner outline drawn the other way round. */
export function markerPath(shape: number, x: number, y: number, radius: number): string {
  const points = markerShapes[shape % 8]!
  const outline = (size: number, reverse: boolean) => {
    if (points.length === 0) {
      const arc = `a${size} ${size} 0 1 ${reverse ? 1 : 0}`
      return `M${round(x - size)} ${round(y)}${arc} ${size * 2} 0${arc} ${-size * 2} 0Z`
    }
    const path = points.map(([dx, dy]) => `${round(x + dx * size)} ${round(y + dy * size)}`)
    return `M${(reverse ? path.reverse() : path).join('L')}Z`
  }
  return outline(radius, false) + (shape < 8 ? '' : outline(radius / 2, true))
}

/** Stroked tiles over a fill. The first slot stays solid. */
const textures: { size: number; d: string }[] = [
  { size: 0, d: '' },
  { size: 8, d: 'M-2 2L2 -2M0 8L8 0M6 10L10 6' },
  { size: 8, d: 'M-2 6L2 10M0 0L8 8M6 -2L10 2' },
  { size: 6, d: 'M3 2.5V3.5' },
  { size: 10, d: 'M0 0L10 10M0 10L10 0' },
  { size: 8, d: 'M0 6L4 2L8 6' },
  { size: 10, d: 'M3 3H7V7H3Z' },
  { size: 14, d: 'M-2 2L2 -2M0 14L14 0M12 16L16 12' },
  { size: 6, d: 'M3 0V6' },
  { size: 6, d: 'M0 3H6' },
  { size: 10, d: 'M5 0V10M0 5H10' },
  { size: 10, d: 'M5 2L8 8H2Z' },
  { size: 14, d: 'M-2 12L2 16M0 0L14 14M12 -2L16 2' },
  { size: 10, d: 'M5 2.5V7.5M2.5 5H7.5' },
  { size: 8, d: 'M2 1V4M6 5V8' },
  { size: 12, d: 'M6 5.5V6.5' },
]

export interface ChartIdentity { color: string; shape: number }

/**
 * Assigned colors win, and the others keep the slot of their position if it is free. Past the palette a series
 * turns neutral. Shapes stay unique for sixteen series, also when a color is assigned twice.
 */
export function chartIdentities(colors: readonly (ChartColor | undefined)[]): ChartIdentity[] {
  const slots: (number | undefined)[] = colors.map(color => (Number.isInteger(color) && color! >= 1 && color! <= 8 ? color : undefined))
  const taken = new Set(slots)
  slots.forEach((slot, index) => {
    if (slot || index >= 8 || taken.has(index + 1)) return
    slots[index] = index + 1
    taken.add(index + 1)
  })
  const shapes = new Set<number>()
  return slots.map((assigned, index) => {
    const slot = assigned ?? [1, 2, 3, 4, 5, 6, 7, 8].find(candidate => !taken.has(candidate))
    if (slot) taken.add(slot)
    // Solid shapes belong to the palette slots, so extra series look for a hollow one first.
    const own = slot && !shapes.has(slot - 1) ? slot - 1 : undefined
    const shape = own ?? [8, 9, 10, 11, 12, 13, 14, 15].find(candidate => !shapes.has(candidate)) ?? index % 16
    shapes.add(shape)
    return { color: slot ? String(slot) : 'other', shape }
  })
}

export class ChartTextures {
  private readonly used = new Map<number, ChartPattern>()
  constructor(private readonly id: string) {}

  /** A filled area plus its texture. */
  fill<Kind extends string>(kind: Kind, key: string, { color, shape }: ChartIdentity, d: string): (Omit<ChartMark, 'kind'> & { kind: Kind | 'texture' })[] {
    const mark = { key, kind, color, d }
    if (shape === 0) return [mark]
    const id = `${this.id}-texture-${shape}`
    if (!this.used.has(shape)) this.used.set(shape, { id, ...textures[shape]! })
    return [mark, { key: `${key}-texture`, kind: 'texture', color, d, fill: `url(#${id})` }]
  }

  /** The matching key symbol. */
  swatch<Kind extends string>(kind: Kind, key: string, style: ChartIdentity) {
    return this.fill(kind, key, style, 'M4 1H12A3 3 0 0 1 15 4V12A3 3 0 0 1 12 15H4A3 3 0 0 1 1 12V4A3 3 0 0 1 4 1Z')
  }

  get patterns() { return [...this.used.values()] }
}

// ── Shared frame ───────────────────────────────────────────

/** Framework ids may hold characters that `url(#…)` cannot. */
export const safeId = (id: string) => `chart-${id.replace(/[^\w-]/g, '_')}`

export function frame(options: ChartOptions, id: string, labels: ChartLabels, summary: ChartSummary) {
  const base = safeId(id)
  return {
    type: summary.type,
    label: options.label,
    description: options.description || undefined,
    hideLabel: options.hideLabel === true,
    titleId: `${base}-title`,
    descriptionId: `${base}-description`,
    imageLabel: `${options.label}. ${labels.summary(summary)}`,
    exploreLabel: `${options.label}. ${labels.explore}`,
    tableLabel: labels.dataTable,
  }
}

export const resolveLabels = (options: ChartOptions): ChartLabels => {
  const { i18n } = options
  const labels: ChartLabels = !i18n
    ? { ...defaultLabels }
    : {
        dataTable: i18n.t('chart.dataTable', defaultLabels.dataTable),
        empty: i18n.t('chart.empty', defaultLabels.empty),
        missing: i18n.t('chart.missing', defaultLabels.missing),
        category: i18n.t('chart.category', defaultLabels.category),
        value: i18n.t('chart.value', defaultLabels.value),
        share: i18n.t('chart.share', defaultLabels.share),
        total: i18n.t('chart.total', defaultLabels.total),
        explore: i18n.t('chart.explore', defaultLabels.explore),
        date: i18n.t('chart.date', defaultLabels.date),
        previousPeriod: i18n.t('chart.previousPeriod', defaultLabels.previousPeriod),
        change: i18n.t('chart.change', defaultLabels.change),
        primaryAxis: i18n.t('chart.primaryAxis', defaultLabels.primaryAxis),
        secondaryAxis: i18n.t('chart.secondaryAxis', defaultLabels.secondaryAxis),
        compareTitle: (current, previous) => i18n.t('chart.compareTitle', '{current} vs {previous}', { current, previous }),
        range: defaultLabels.range,
        summary: ({ type, series, points, min, max, secondaryMin, secondaryMax, primaryAxisLabel, secondaryAxisLabel, total, missing, first, last }) => {
          const values = min === undefined ? '' : i18n.t('chart.valuesRange', ', values from {min} to {max}', { min, max: max ?? '' })
          const gaps = (countText: string) => (missing ? i18n.t('chart.withoutData', ', {count} without data', { count: countText }) : '')
          if (type === 'sparkline') {
            const pts = i18n.t('chart.unitValue', { one: '{count} value', other: '{count} values' }, { count: points })
            const gapStr = gaps(i18n.t('chart.unitValue', { one: '{count} value', other: '{count} values' }, { count: missing ?? 0 }))
            return min === undefined
              ? i18n.t('chart.summarySparkline', 'Trend of {points}{gaps}', { points: pts, gaps: gapStr })
              : i18n.t('chart.summarySparklineRange', 'Trend of {points} from {min} to {max}, first {first}, last {last}{gaps}', {
                  points: pts, min, max: max ?? '', first: first ?? '', last: last ?? '', gaps: gapStr,
                })
          }
          if (type === 'heatmap') {
            return i18n.t('chart.summaryHeatmap', 'Heatmap with {rows} and {columns}{values}{gaps}', {
              rows: i18n.t('chart.unitRow', { one: '{count} row', other: '{count} rows' }, { count: series }),
              columns: i18n.t('chart.unitColumn', { one: '{count} column', other: '{count} columns' }, { count: points }),
              values,
              gaps: gaps(i18n.t('chart.unitCell', { one: '{count} cell', other: '{count} cells' }, { count: missing ?? 0 })),
            })
          }
          if (type === 'calendar') {
            const gapStr = gaps(i18n.t('chart.unitDay', { one: '{count} day', other: '{count} days' }, { count: missing ?? 0 }))
            return first === undefined
              ? i18n.t('chart.summaryCalendar', 'Calendar heatmap{values}{gaps}', { values, gaps: gapStr })
              : i18n.t('chart.summaryCalendarRange', 'Calendar heatmap from {first} to {last}{values}{gaps}', { first, last: last ?? '', values, gaps: gapStr })
          }
          if (type === 'donut') {
            const items = i18n.t('chart.unitItem', { one: '{count} item', other: '{count} items' }, { count: points })
            return total === undefined
              ? i18n.t('chart.summaryDonut', 'Donut chart with {items}', { items })
              : i18n.t('chart.summaryDonutTotal', 'Donut chart with {items}, total {total}', { items, total })
          }
          const seriesText = i18n.t('chart.unitSeries', { one: '{count} series', other: '{count} series' }, { count: series })
          const categoriesText = i18n.t('chart.unitCategory', { one: '{count} category', other: '{count} categories' }, { count: points })
          const text = { series: seriesText, categories: categoriesText, values }
          if (type === 'combo') {
            const axis = (name: string, low: string, high: string | undefined) => i18n.t('chart.axisRange', ', {name} from {min} to {max}', { name, min: low, max: high ?? '' })
            const primary = min !== undefined && primaryAxisLabel ? axis(primaryAxisLabel, min, max) : values
            const secondary = secondaryMin === undefined ? ''
              : axis(secondaryAxisLabel ?? i18n.t('chart.secondaryAxisName', 'secondary axis'), secondaryMin, secondaryMax)
            return i18n.t('chart.summaryCombo', 'Combo chart with {series} and {categories}{values}', { ...text, values: primary + secondary })
          }
          if (type === 'area') return i18n.t('chart.summaryArea', 'Area chart with {series} and {categories}{values}', text)
          return type === 'line'
            ? i18n.t('chart.summaryLine', 'Line chart with {series} and {categories}{values}', text)
            : i18n.t('chart.summaryBar', 'Bar chart with {series} and {categories}{values}', text)
        },
      }
  for (const [key, value] of Object.entries(options.labels ?? {})) {
    if (value !== undefined) Object.assign(labels, { [key]: value })
  }
  return labels
}

export const emptyPoint = (valueText: string): ChartPoint => ({ valueText, title: '', rows: [], highlight: '', marks: [], left: '0%', top: '0%', side: 'start' })

// ── Annotations: target lines and marked ranges ────────────

interface NormalizedTarget {
  label: string
  value: number
  axis: ChartAxis
  color: string
}

interface NormalizedRange {
  label: string
  low: number
  high: number
  axis: ChartAxis
  color: string
}

export interface ChartAnnotations {
  behindMarks: ChartMark[]
  aboveMarks: ChartMark[]
  legend: ChartKey[]
  readoutRows: ChartKey[]
  readoutText: string[]
  tableColumns: { header: string; value: string }[]
}

function normalizeAnnotations(
  targets: readonly ChartTargetLine[] | undefined,
  ranges: readonly ChartMarkedRange[] | undefined,
): { targets: NormalizedTarget[]; ranges: NormalizedRange[] } {
  const validTargets: NormalizedTarget[] = []
  for (const target of targets ?? []) {
    if (!target || !isValue(target.value)) continue
    validTargets.push({
      label: target.label,
      value: target.value,
      axis: target.axis === 'secondary' ? 'secondary' : 'primary',
      color: optionalColor(target.color, 'target'),
    })
  }
  const validRanges: NormalizedRange[] = []
  for (const range of ranges ?? []) {
    if (!range || !isValue(range.from) || !isValue(range.to)) continue
    validRanges.push({
      label: range.label,
      low: Math.min(range.from, range.to),
      high: Math.max(range.from, range.to),
      axis: range.axis === 'secondary' ? 'secondary' : 'primary',
      color: optionalColor(range.color, 'range'),
    })
  }
  return { targets: validTargets, ranges: validRanges }
}

/** Build marks, legend entries, readout rows, and table columns for target lines and marked ranges. */
export function buildAnnotations(
  targets: readonly ChartTargetLine[] | undefined,
  ranges: readonly ChartMarkedRange[] | undefined,
  context: {
    left: number
    right: number
    yPrimary: (value: number) => number
    ySecondary?: (value: number) => number
    formatPrimary: (value: number) => string
    formatSecondary?: (value: number) => string
    labels: ChartLabels
  },
): ChartAnnotations {
  const normalized = normalizeAnnotations(targets, ranges)
  const behindMarks: ChartMark[] = []
  const aboveMarks: ChartMark[] = []
  const legend: ChartKey[] = []
  const readoutRows: ChartKey[] = []
  const readoutText: string[] = []
  const tableColumns: { header: string; value: string }[] = []

  const yFor = (axis: ChartAxis) => (axis === 'secondary' && context.ySecondary ? context.ySecondary : context.yPrimary)
  const fmtFor = (axis: ChartAxis) => (axis === 'secondary' && context.formatSecondary ? context.formatSecondary : context.formatPrimary)

  normalized.ranges.forEach((range, index) => {
    const y = yFor(range.axis)
    const fmt = fmtFor(range.axis)
    const topY = round(y(range.high))
    const bottomY = round(y(range.low))
    const bandTop = Math.abs(bottomY - topY) < 2 ? round((topY + bottomY) / 2 - 1) : Math.min(topY, bottomY)
    const bandBottom = Math.abs(bottomY - topY) < 2 ? round((topY + bottomY) / 2 + 1) : Math.max(topY, bottomY)
    const d = `M${round(context.left)} ${bandTop}H${round(context.right)}V${bandBottom}H${round(context.left)}Z`
    behindMarks.push({ key: `range-${index}`, kind: 'range', color: range.color, d })
    const formatted = range.low === range.high ? fmt(range.low) : context.labels.range(fmt(range.low), fmt(range.high))
    const swatch: ChartMark[] = [{ key: 'range', kind: 'range', color: range.color, d: 'M1 3H15V13H1Z' }]
    const item: ChartKey = { key: `range-${index}`, label: range.label, value: formatted, marks: swatch }
    legend.push(item)
    readoutRows.push(item)
    readoutText.push(`${range.label} ${formatted}`)
    tableColumns.push({ header: range.label, value: formatted })
  })

  normalized.targets.forEach((target, index) => {
    const y = round(yFor(target.axis)(target.value))
    const fmt = fmtFor(target.axis)
    const d = `M${round(context.left)} ${y}H${round(context.right)}`
    aboveMarks.push({ key: `target-${index}`, kind: 'target', color: target.color, d })
    const formatted = fmt(target.value)
    const swatch: ChartMark[] = [{ key: 'target', kind: 'target', color: target.color, d: `M0 ${KEY_CENTER}H16` }]
    const item: ChartKey = { key: `target-${index}`, label: target.label, value: formatted, marks: swatch }
    legend.push(item)
    readoutRows.push(item)
    readoutText.push(`${target.label} ${formatted}`)
    tableColumns.push({ header: target.label, value: formatted })
  })

  return { behindMarks, aboveMarks, legend, readoutRows, readoutText, tableColumns }
}

// ── Cartesian primitives ───────────────────────────────────

export interface Plot {
  left: number
  right: number
  top: number
  bottom: number
  /** Center of a category. */
  x: (index: number) => number
  y: (value: number) => number
  /** Distance between categories. */
  step: number
  baseline: number
}

interface Row {
  style: ChartIdentity
  name: string
  values: (number | undefined)[]
  type?: 'bar' | 'line'
  axis?: ChartAxis
}

export function categoryAxis(names: string[], plot: Pick<Plot, 'left' | 'right' | 'x' | 'step'>, y: number): ChartText[] {
  if (names.length === 0) return []
  const gap = 8
  // Long names share space by skipping categories first, then by shortening.
  const wanted = Math.min(96, Math.max(...names.map(textWidth)))
  const inset = plot.x(0) - plot.left
  // The first name may start at the plot's edge instead of its center, which leaves less space before the next one.
  const roomFor = (stride: number) => (stride >= names.length
    ? plot.right - plot.left
    : Math.min(stride * plot.step - gap, (inset + stride * plot.step - gap) / 1.5))
  let stride = 1
  while (stride < names.length && roomFor(stride) < wanted) stride++
  const room = Math.max(GLYPH_WIDTH * 2, roomFor(stride))
  const result: ChartText[] = []
  let end = -Infinity
  for (let index = 0; index < names.length; index += stride) {
    const text = truncate(names[index]!, room)
    const half = Math.min(textWidth(text), plot.right - plot.left) / 2
    // Edge names move inside the plot, which can take the place of their neighbor.
    const x = clamp(plot.x(index), plot.left + half, plot.right - half)
    if (x - half < end + 2) continue
    end = x + half
    result.push({ key: String(index), x: round(x), y, text, anchor: 'middle' })
  }
  return result
}

/** Column with a rounded outer end and a square inner end. */
function barPath(x: number, width: number, fromY: number, toY: number, rounded = true, minHeight = 1): string {
  const up = toY <= fromY
  const height = Math.max(minHeight, Math.abs(toY - fromY))
  const end = up ? fromY - height : fromY + height
  if (!rounded) {
    return `M${round(x)} ${round(fromY)}V${round(end)}H${round(x + width)}V${round(fromY)}Z`
  }
  const radius = Math.min(4, width / 2, height)
  const inner = up ? end + radius : end - radius
  return `M${round(x)} ${round(fromY)}V${round(inner)}Q${round(x)} ${round(end)} ${round(x + radius)} ${round(end)}H${
    round(x + width - radius)}Q${round(x + width)} ${round(end)} ${round(x + width)} ${round(inner)}V${round(fromY)}Z`
}

interface Drawing {
  marks: ChartMark[]
  patterns: ChartPattern[]
  keyMarks: ChartMark[][]
  comparisonKeyMarks: (ChartMark[] | undefined)[]
  highlight: (index: number) => string
  pointMarks: (index: number) => ChartMark[]
}

function lineKeyMarks(style: ChartIdentity, comparison = false): ChartMark[] {
  return [
    { key: 'line', kind: comparison ? 'comparison-line' : 'line', color: style.color, d: `M0 ${KEY_CENTER}H16` },
    { key: 'marker', kind: comparison ? 'comparison-marker' : 'marker', color: style.color, d: markerPath(style.shape, KEY_CENTER, KEY_CENTER, 4) },
  ]
}

function drawLineSeries(
  row: Row,
  rowKey: string,
  plot: Pick<Plot, 'x' | 'y' | 'step'>,
  comparison = false,
): ChartMark[] {
  const marks: ChartMark[] = []
  const stride = Math.max(1, Math.ceil(32 / Math.max(plot.step, 1)))
  let d = ''
  let drawing = false
  row.values.forEach((value, index) => {
    if (value === undefined) { drawing = false; return }
    d += `${drawing ? 'L' : 'M'}${round(plot.x(index))} ${round(plot.y(value))}`
    drawing = true
  })
  if (!d) return marks
  marks.push({ key: `${rowKey}-line`, kind: comparison ? 'comparison-line' : 'line', color: row.style.color, d })
  const markers = row.values.flatMap((value, index) => {
    if (value === undefined) return []
    const alone = row.values[index - 1] === undefined && row.values[index + 1] === undefined
    return alone || index % stride === 0 ? [markerPath(row.style.shape, plot.x(index), plot.y(value), comparison ? 3.5 : 4)] : []
  })
  if (markers.length) {
    marks.push({ key: `${rowKey}-markers`, kind: comparison ? 'comparison-marker' : 'marker', color: row.style.color, d: markers.join('') })
  }
  return marks
}

function drawLines(rows: Row[], plot: Plot, comparisonRows?: (Row | undefined)[]): Drawing {
  const marks: ChartMark[] = []
  comparisonRows?.forEach((comp, row) => {
    if (comp) marks.push(...drawLineSeries(comp, `cmp-${row}`, plot, true))
  })
  rows.forEach((entry, row) => {
    marks.push(...drawLineSeries(entry, String(row), plot, false))
  })
  return {
    marks,
    patterns: [],
    keyMarks: rows.map(({ style }) => lineKeyMarks(style, false)),
    comparisonKeyMarks: rows.map(({ style }, row) => (comparisonRows?.[row] ? lineKeyMarks(style, true) : undefined)),
    highlight: index => `M${round(plot.x(index))} ${plot.top}V${plot.bottom}`,
    pointMarks: index => [
      ...(comparisonRows?.flatMap((comp, row): ChartMark[] => {
        const value = comp?.values[index]
        return value === undefined ? [] : [{
          key: `cmp-${row}`, kind: 'comparison-marker', color: comp!.style.color, d: markerPath(comp!.style.shape, plot.x(index), plot.y(value), 5),
        }]
      }) ?? []),
      ...rows.flatMap(({ style, values }, row): ChartMark[] => {
        const value = values[index]
        return value === undefined ? [] : [{
          key: String(row), kind: 'marker', color: style.color, d: markerPath(style.shape, plot.x(index), plot.y(value), 6),
        }]
      }),
    ],
  }
}

function drawAreas(
  rows: Row[],
  plot: Plot,
  id: string,
  stacked: boolean,
  stack: StackResult | undefined,
  comparisonRows?: (Row | undefined)[],
  comparisonStack?: StackResult,
): Drawing {
  const textures = new ChartTextures(id)
  const fills: ChartMark[] = []
  const lines: ChartMark[] = []
  const stride = Math.max(1, Math.ceil(32 / Math.max(plot.step, 1)))

  const plottedY = (rowIndex: number, index: number): { startY: number; endY: number } | undefined => {
    if (stacked && stack) {
      const seg = stack.segments[rowIndex]?.[index]
      return seg ? { startY: plot.y(seg.start), endY: plot.y(seg.end) } : undefined
    }
    const value = rows[rowIndex]!.values[index]
    return value === undefined ? undefined : { startY: plot.baseline, endY: plot.y(value) }
  }

  // Every fill lies below every line, so an overlapping area never tints the line of another series.
  rows.forEach(({ style, values }, rowIndex) => {
    let areaPath = ''
    let linePath = ''
    const markers: string[] = []
    let run: { x: number; startY: number; endY: number }[] = []

    const flushRun = () => {
      if (run.length >= 2) {
        const topEdge = run.map(({ x, endY }, idx) => `${idx === 0 ? 'M' : 'L'}${round(x)} ${round(endY)}`).join('')
        const bottomEdge = [...run].reverse().map(({ x, startY }) => `L${round(x)} ${round(startY)}`).join('')
        areaPath += `${topEdge}${bottomEdge}Z`
      }
      run = []
    }

    values.forEach((_, index) => {
      const coords = plottedY(rowIndex, index)
      if (!coords) { flushRun(); return }
      const x = plot.x(index)
      linePath += `${run.length === 0 ? 'M' : 'L'}${round(x)} ${round(coords.endY)}`
      run.push({ x, ...coords })
      const alone = values[index - 1] === undefined && values[index + 1] === undefined
      if (alone || index % stride === 0) markers.push(markerPath(style.shape, x, coords.endY, 4))
    })
    flushRun()

    if (areaPath) fills.push(...textures.fill('area', `${rowIndex}-area`, style, areaPath))
    if (linePath) lines.push({ key: `${rowIndex}-line`, kind: 'line', color: style.color, d: linePath })
    if (markers.length) lines.push({ key: `${rowIndex}-markers`, kind: 'marker', color: style.color, d: markers.join('') })
  })

  // Comparison period draws as dashed lines on top so stacked fills never turn muddy.
  comparisonRows?.forEach((comp, rowIndex) => {
    if (!comp) return
    const values = stacked && comparisonStack
      ? comp.values.map((_, index) => comparisonStack.segments[rowIndex]?.[index]?.end)
      : comp.values
    lines.push(...drawLineSeries({ ...comp, values }, `cmp-${rowIndex}`, plot, true))
  })

  const keyMarks = rows.map(({ style }) => [
    ...textures.swatch('area', 'key', style),
    { key: 'line', kind: 'line' as const, color: style.color, d: 'M1 8H15' },
  ])

  return {
    marks: [...fills, ...lines],
    patterns: textures.patterns,
    keyMarks,
    comparisonKeyMarks: rows.map(({ style }, row) => (comparisonRows?.[row] ? lineKeyMarks(style, true) : undefined)),
    highlight: index => `M${round(plot.x(index))} ${plot.top}V${plot.bottom}`,
    pointMarks: index => [
      ...(comparisonRows?.flatMap((comp, rowIndex): ChartMark[] => {
        if (!comp) return []
        const value = stacked && comparisonStack
          ? comparisonStack.segments[rowIndex]?.[index]?.end
          : comp.values[index]
        return value === undefined ? [] : [{
          key: `cmp-${rowIndex}`, kind: 'comparison-marker', color: comp.style.color, d: markerPath(comp.style.shape, plot.x(index), plot.y(value), 5),
        }]
      }) ?? []),
      ...rows.flatMap(({ style }, rowIndex): ChartMark[] => {
        const coords = plottedY(rowIndex, index)
        return coords ? [{
          key: String(rowIndex), kind: 'marker', color: style.color, d: markerPath(style.shape, plot.x(index), coords.endY, 6),
        }] : []
      }),
    ],
  }
}

function drawBars(
  rows: Row[],
  plot: Plot,
  id: string,
  layout: BarChartLayout,
  stack?: StackResult,
  comparisonRows?: (Row | undefined)[],
  comparisonStack?: StackResult,
): Drawing {
  const textures = new ChartTextures(id)
  const hasComparison = Boolean(comparisonRows?.some(Boolean))
  const marks: ChartMark[] = []

  if (layout === 'grouped') {
    const slots = rows.flatMap((row, index) => (comparisonRows?.[index] ? [{ kind: 'cmp' as const, index, row: comparisonRows[index]! }, { kind: 'cur' as const, index, row }] : [{ kind: 'cur' as const, index, row }]))
    const gap = slots.length > 1 ? 2 : 0
    const width = clamp((plot.step * 0.8 - gap * (slots.length - 1)) / Math.max(1, slots.length), 1, 24)
    const group = width * slots.length + gap * (slots.length - 1)
    slots.forEach((slot, slotIndex) => {
      const d = slot.row.values.flatMap((value, index) => {
        if (value === undefined || value === 0) return []
        return [barPath(plot.x(index) - group / 2 + slotIndex * (width + gap), width, plot.baseline, plot.y(value))]
      }).join('')
      if (d) {
        marks.push(...textures.fill(
          slot.kind === 'cmp' ? 'comparison-bar' : 'bar',
          slot.kind === 'cmp' ? `cmp-${slot.index}` : String(slot.index),
          slot.row.style,
          d,
        ))
      }
    })
  } else if (stack) {
    const columns = hasComparison ? 2 : 1
    const gap = columns > 1 ? 3 : 0
    const width = clamp((plot.step * 0.72 - gap * (columns - 1)) / columns, 2, 36)
    const group = width * columns + gap * (columns - 1)

    const emitStack = (stackData: StackResult, stackRows: (Row | undefined)[], colIndex: number, isComparison: boolean) => {
      stackRows.forEach((row, rowIndex) => {
        if (!row) return
        const rowSegments = stackData.segments[rowIndex]!
        const d = rowSegments.flatMap((segment, index) => {
          if (!segment || !segment.visible) return []
          const x = plot.x(index) - group / 2 + colIndex * (width + gap)
          return [barPath(x, width, plot.y(segment.start), plot.y(segment.end), segment.outer, 0)]
        }).join('')
        if (d) {
          marks.push(...textures.fill(
            isComparison ? 'comparison-bar' : 'bar',
            isComparison ? `cmp-${rowIndex}` : String(rowIndex),
            row.style,
            d,
          ))
        }
      })
    }

    if (hasComparison && comparisonStack && comparisonRows) {
      emitStack(comparisonStack, comparisonRows, 0, true)
      emitStack(stack, rows, 1, false)
    } else {
      emitStack(stack, rows, 0, false)
    }
  }

  const keyMarks = rows.map(({ style }) => textures.swatch('bar', 'key', style))
  const comparisonKeyMarks = rows.map(({ style }, index) => (comparisonRows?.[index] ? textures.swatch('comparison-bar', 'key-cmp', style) : undefined))
  return {
    marks,
    keyMarks,
    comparisonKeyMarks,
    patterns: textures.patterns,
    highlight: index => {
      const left = round(plot.x(index) - plot.step / 2)
      return `M${left} ${plot.top}H${round(left + plot.step)}V${plot.bottom}H${left}Z`
    },
    pointMarks: () => [],
  }
}

// ── Shared helpers for comparison alignment ────────────────

/** Previous series that belong to a current one; others are not plotted, so they must not stretch an axis either. */
const pairedSeries = (comparison: ChartComparison | undefined, count: number) => (comparison?.series ?? []).slice(0, count)

interface ComparisonContext {
  label: string
  rows: (Row | undefined)[]
  rowNames: (string | undefined)[]
  categories?: readonly string[]
}

function resolveComparison(
  comparison: ChartComparison | undefined,
  rows: Row[],
  count: number,
  labels: ChartLabels,
): ComparisonContext | undefined {
  if (!comparison || !comparison.series?.length) return undefined
  const label = comparison.label || labels.previousPeriod
  const alignedRows: (Row | undefined)[] = rows.map((row, index) => {
    const source = comparison.series[index]
    if (!source) return undefined
    return {
      name: source.name,
      style: row.style,
      values: Array.from({ length: count }, (_, point) => {
        const value = source.values[point]
        return isValue(value) ? value : undefined
      }),
    }
  })
  const rowNames = alignedRows.map((comp, index) => {
    if (!comp) return undefined
    const baseName = rows[index]!.name
    if (!comp.name || comp.name === baseName) return rows.length === 1 ? label : `${baseName} (${label})`
    return comp.name
  })
  return { label, rows: alignedRows, rowNames, categories: comparison.categories }
}

// ── Cartesian views (Line, Bar, Area) ──────────────────────

function cartesianView(
  type: 'line' | 'bar' | 'area',
  options: LineChartOptions & BarChartOptions & AreaChartOptions,
  id: string,
  measuredWidth?: number,
): ChartView {
  const labels = resolveLabels(options)
  const formats = numberFormats(options)
  const width = dimension(measuredWidth, DEFAULT_WIDTH, 120)
  const height = dimension(options.height, 280, 120)
  const series = options.series ?? []
  const comparisonSeries = pairedSeries(options.comparison, series.length)
  const count = Math.max(
    options.categories?.length ?? 0,
    ...series.map(({ values }) => values.length),
    ...comparisonSeries.map(({ values }) => values.length),
  )
  const names = Array.from({ length: count }, (_, index) => options.categories?.[index] ?? String(index + 1))
  const styles = chartIdentities(series.map(({ color }) => color))
  const rows: Row[] = series.map(({ name, values }, index) => ({
    name,
    style: styles[index]!,
    values: names.map((_, point) => { const value = values[point]; return isValue(value) ? value : undefined }),
  }))

  const barLayout: BarChartLayout = type === 'bar'
    ? (options.layout === 'stacked' || options.layout === 'percent' ? options.layout : 'grouped')
    : 'grouped'
  const areaStacked = type === 'area' && options.stacked === true
  const isStacked = (type === 'bar' && barLayout !== 'grouped') || areaStacked
  const isPercent = type === 'bar' && barLayout === 'percent'

  const comp = resolveComparison(options.comparison, rows, count, labels)
  const stack = isStacked ? stackSeries(rows, count, isPercent ? 'percent' : 'stacked') : undefined
  const compStack = isStacked && comp
    ? stackSeries(comp.rows.map(row => row ?? { values: [] }), count, isPercent ? 'percent' : 'stacked')
    : undefined

  let min = Infinity
  let max = -Infinity
  let hasValues = false

  if (stack) {
    if (stack.hasValues) {
      hasValues = true
      min = Math.min(min, stack.min)
      max = Math.max(max, stack.max)
    }
    if (compStack?.hasValues) {
      hasValues = true
      min = Math.min(min, compStack.min)
      max = Math.max(max, compStack.max)
    }
  } else {
    for (const { values } of rows) {
      for (const value of values) {
        if (value === undefined) continue
        hasValues = true
        min = Math.min(min, value)
        max = Math.max(max, value)
      }
    }
    for (const row of comp?.rows ?? []) {
      if (!row) continue
      for (const value of row.values) {
        if (value === undefined) continue
        hasValues = true
        min = Math.min(min, value)
        max = Math.max(max, value)
      }
    }
  }

  // The axis of shares ends at 0% and 100%, so an annotation outside it has no place there.
  const targets = isPercent ? options.targets?.filter(target => target?.value >= 0 && target.value <= 1) : options.targets
  const ranges = isPercent
    ? options.ranges
      ?.filter(range => Math.max(range?.from, range?.to) >= 0 && Math.min(range.from, range.to) <= 1)
      .map(range => ({ ...range, from: clamp(range.from, 0, 1), to: clamp(range.to, 0, 1) }))
    : options.ranges
  // Include target lines and marked ranges in the automatic value domain so annotations never clip.
  const normAnn = normalizeAnnotations(targets, ranges)
  let scaleMin = min
  let scaleMax = max
  if (hasValues && !isPercent) {
    for (const target of normAnn.targets) {
      scaleMin = Math.min(scaleMin, target.value)
      scaleMax = Math.max(scaleMax, target.value)
    }
    for (const range of normAnn.ranges) {
      scaleMin = Math.min(scaleMin, range.low)
      scaleMax = Math.max(scaleMax, range.high)
    }
  }

  const zero = type === 'bar' || areaStacked || options.zeroBaseline !== false
  const top = 12
  const bottom = height - 28
  const valueScale = createValueScale({
    min: scaleMin,
    max: scaleMax,
    hasValues,
    top,
    bottom,
    maxLabelWidth: width * 0.35,
    zeroBaseline: zero,
    formats,
    explicitMin: options.min,
    explicitMax: options.max,
    fixedPercent: isPercent,
  })

  const left = hasValues ? round(Math.max(...valueScale.labels.map(textWidth)) + 14) : 12
  const right = width - 12
  const band = type === 'bar' || count < 2
  const step = band ? (right - left) / Math.max(1, count) : (right - left) / (count - 1)
  const plot: Plot = {
    left, right, top, bottom, step,
    y: valueScale.y,
    x: index => (band ? left + step * (index + 0.5) : left + step * index),
    baseline: valueScale.baseline,
  }

  const chartSafeId = safeId(id)
  const drawing = type === 'line'
    ? drawLines(rows, plot, comp?.rows)
    : type === 'area'
      ? drawAreas(rows, plot, chartSafeId, areaStacked, stack, comp?.rows, compStack)
      : drawBars(rows, plot, chartSafeId, barLayout, stack, comp?.rows, compStack)

  const annotations = hasValues
    ? buildAnnotations(targets, ranges, {
        left, right, yPrimary: valueScale.y,
        formatPrimary: isPercent ? formats.percent : formats.value,
        labels,
      })
    : { behindMarks: [], aboveMarks: [], legend: [], readoutRows: [], readoutText: [], tableColumns: [] }

  const cell = (value: number | undefined) => (value === undefined ? labels.missing : formats.value(value))
  const percentCell = (rowIndex: number, index: number, value: number | undefined, stackData: StackResult | undefined) => {
    if (value === undefined) return labels.missing
    const formatted = formats.value(value)
    const seg = stackData?.segments[rowIndex]?.[index]
    if (!seg || seg.share === undefined) return formatted
    return `${formatted} (${formats.percent(seg.share)})`
  }

  // Legend: show when >1 series, or when annotations/comparison are present, unless explicitly hidden.
  const hasAnnotations = annotations.legend.length > 0
  const hasComparison = Boolean(comp?.rows.some(Boolean))
  const legend: ChartKey[] = options.hideLegend
    ? []
    : (rows.length > 1 || hasAnnotations || hasComparison)
        ? [
            ...rows.flatMap(({ name }, index): ChartKey[] => {
              const items: ChartKey[] = [{ key: String(index), label: name, marks: drawing.keyMarks[index]! }]
              const cmpMarks = drawing.comparisonKeyMarks[index]
              const cmpName = comp?.rowNames[index]
              if (cmpMarks && cmpName) items.push({ key: `cmp-${index}`, label: cmpName, marks: cmpMarks })
              return items
            }),
            ...annotations.legend,
          ]
        : []

  // Table columns and rows
  const showTotalColumn = isStacked && !isPercent && rows.length > 1
  const table: ChartTable | undefined = rows.length && count ? {
    caption: options.label,
    columns: [
      labels.category,
      ...rows.flatMap(({ name }, rowIndex) => {
        const cols = [name]
        const cmpName = comp?.rowNames[rowIndex]
        if (cmpName) {
          cols.push(cmpName, rows.length === 1 ? labels.change : `${name} ${labels.change}`)
        }
        return cols
      }),
      ...(showTotalColumn ? [labels.total] : []),
      ...annotations.tableColumns.map(({ header }) => header),
    ],
    rows: names.map((header, index) => {
      const prevCat = comp?.categories?.[index]
      const rowHeader = prevCat ? labels.compareTitle(header, prevCat) : header
      const cells: string[] = []
      rows.forEach(({ values }, rowIndex) => {
        const curVal = values[index]
        cells.push(isPercent ? percentCell(rowIndex, index, curVal, stack) : cell(curVal))
        const cmpRow = comp?.rows[rowIndex]
        if (cmpRow) {
          const prevVal = cmpRow.values[index]
          cells.push(isPercent ? percentCell(rowIndex, index, prevVal, compStack) : cell(prevVal))
          const delta = compareValue(curVal, prevVal, formats)
          cells.push(delta ? delta.text : '–')
        }
      })
      if (showTotalColumn) cells.push(cell(stack?.totals[index]))
      for (const col of annotations.tableColumns) cells.push(col.value)
      return { key: String(index), header: rowHeader, cells }
    }),
  } : undefined

  const summaryMin = hasValues ? (isPercent ? formats.percent(0) : formats.value(min)) : undefined
  const summaryMax = hasValues ? (isPercent ? formats.percent(1) : formats.value(max)) : undefined

  return {
    ...frame(options, id, labels, {
      type, series: rows.length, points: count,
      ...(hasValues && { min: summaryMin, max: summaryMax }),
    }),
    width,
    height,
    patterns: drawing.patterns,
    grid: hasValues ? valueScale.ticks.values.map((value, index) => ({
      key: String(index), d: `M${left} ${round(valueScale.y(value))}H${right}`, baseline: value === 0,
    })) : [],
    axis: hasValues ? [
      ...valueScale.ticks.values.map((value, index): ChartText => ({
        key: `value-${index}`, x: left - 8, y: round(valueScale.y(value) + 4), text: valueScale.labels[index]!, anchor: 'end',
      })),
      ...categoryAxis(names, plot, height - 8),
    ] : [],
    marks: [...annotations.behindMarks, ...drawing.marks, ...annotations.aboveMarks],
    legend,
    empty: hasValues ? undefined : labels.empty,
    table,
    plot: hasValues ? { left, top, right, bottom, band, min, max } : undefined,
    count: hasValues ? count : 0,
    lastIndex: hasValues ? count - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyPoint(labels.empty)
      const index = clamp(requested, 0, count - 1)
      const prevCat = comp?.categories?.[index]
      const title = prevCat ? labels.compareTitle(names[index]!, prevCat) : names[index]!
      const tooltipRows: ChartKey[] = []
      const spokenParts: string[] = []

      rows.forEach(({ name, values }, rowIndex) => {
        const curVal = values[index]
        const curText = isPercent ? percentCell(rowIndex, index, curVal, stack) : cell(curVal)
        tooltipRows.push({ key: String(rowIndex), label: name, value: curText, marks: drawing.keyMarks[rowIndex]! })

        const cmpRow = comp?.rows[rowIndex]
        const cmpName = comp?.rowNames[rowIndex]
        if (cmpRow && cmpName) {
          const prevVal = cmpRow.values[index]
          const prevText = isPercent ? percentCell(rowIndex, index, prevVal, compStack) : cell(prevVal)
          const delta = compareValue(curVal, prevVal, formats)
          tooltipRows.push({
            key: `cmp-${rowIndex}`,
            label: cmpName,
            value: prevText,
            marks: drawing.comparisonKeyMarks[rowIndex] ?? [],
          })
          if (delta) {
            tooltipRows.push({
              key: `diff-${rowIndex}`,
              label: rows.length === 1 ? labels.change : `${name} ${labels.change}`,
              value: delta.text,
              marks: [],
            })
          }
          if (rows.length === 1) {
            spokenParts.push(`${curText}, ${cmpName} ${prevText}${delta ? `, ${labels.change} ${delta.text}` : ''}`)
          } else {
            spokenParts.push(`${name} ${curText} (${cmpName} ${prevText}${delta ? `, ${labels.change} ${delta.text}` : ''})`)
          }
        } else {
          spokenParts.push(rows.length === 1 ? curText : `${name} ${curText}`)
        }
      })

      if (showTotalColumn) {
        const totalText = cell(stack?.totals[index])
        tooltipRows.push({ key: 'total', label: labels.total, value: totalText, marks: [] })
        spokenParts.push(`${labels.total} ${totalText}`)
      }

      tooltipRows.push(...annotations.readoutRows)
      spokenParts.push(...annotations.readoutText)

      const x = plot.x(index)
      return {
        title,
        valueText: `${title}: ${spokenParts.join(', ')}`,
        rows: tooltipRows,
        highlight: drawing.highlight(index),
        marks: drawing.pointMarks(index),
        left: `${round((x / width) * 100)}%`,
        top: `${round((top / height) * 100)}%`,
        side: x > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: x => {
      if (!hasValues || x < 0 || x > width) return undefined
      return clamp(band ? Math.floor((x - left) / step) : Math.round((x - left) / step), 0, count - 1)
    },
  }
}

/** Lines over ordered categories. `width` is the measured plot width; omit it on the server. */
export function lineChartView(options: LineChartOptions, id: string, width?: number): ChartView {
  return cartesianView('line', options, id, width)
}

/** Grouped, stacked, or 100%-stacked columns on a zero baseline. `width` is the measured plot width; omit it on the server. */
export function barChartView(options: BarChartOptions, id: string, width?: number): ChartView {
  return cartesianView('bar', options, id, width)
}

/** Single or stacked areas over ordered categories. `width` is the measured plot width; omit it on the server. */
export function areaChartView(options: AreaChartOptions, id: string, width?: number): ChartView {
  return cartesianView('area', options, id, width)
}

// ── Combo chart (bars + lines, optional second axis) ───────

/** Bars and lines in one chart, sharing one axis by default or using a clearly labelled second axis. */
export function comboChartView(options: ComboChartOptions, id: string, measuredWidth?: number): ChartView {
  const labels = resolveLabels(options)
  const primaryFormats = numberFormats(options)
  const secondaryFormats = options.formatSecondaryValue
    ? numberFormats({ locale: options.locale, i18n: options.i18n, formatValue: options.formatSecondaryValue })
    : primaryFormats

  const width = dimension(measuredWidth, DEFAULT_WIDTH, 120)
  const height = dimension(options.height, 280, 120)
  const rawSeries = options.series ?? []
  const comparisonSeries = pairedSeries(options.comparison, rawSeries.length)
  const count = Math.max(
    options.categories?.length ?? 0,
    ...rawSeries.map(({ values }) => values.length),
    ...comparisonSeries.map(({ values }) => values.length),
  )
  const names = Array.from({ length: count }, (_, index) => options.categories?.[index] ?? String(index + 1))
  const styles = chartIdentities(rawSeries.map(({ color }) => color))
  const rows: Row[] = rawSeries.map((item, index) => ({
    name: item.name,
    style: styles[index]!,
    type: item.type === 'line' ? 'line' : 'bar',
    axis: item.axis === 'secondary' ? 'secondary' : 'primary',
    values: names.map((_, point) => { const value = item.values[point]; return isValue(value) ? value : undefined }),
  }))

  const comp = resolveComparison(options.comparison, rows, count, labels)
  const barLayout: 'grouped' | 'stacked' = options.barLayout === 'stacked' ? 'stacked' : 'grouped'

  const primaryRows = rows.filter(row => row.axis === 'primary')
  const secondaryRows = rows.filter(row => row.axis === 'secondary')
  const hasSecondary = secondaryRows.length > 0

  const primaryBars = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.type === 'bar' && row.axis === 'primary')
  const secondaryBars = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.type === 'bar' && row.axis === 'secondary')

  const stackBars = (bars: { row: Row; index: number }[]) => (barLayout === 'stacked' && bars.length > 0
    ? {
        current: stackSeries(bars.map(({ row }) => row), count, 'stacked'),
        previous: bars.some(({ index }) => comp?.rows[index])
          ? stackSeries(bars.map(({ index }) => comp?.rows[index] ?? { values: [] }), count, 'stacked')
          : undefined,
      }
    : undefined)
  const primaryBarStack = stackBars(primaryBars)
  const secondaryBarStack = stackBars(secondaryBars)

  const axisExtent = (axis: ChartAxis, barStack: ReturnType<typeof stackBars>) => {
    let min = Infinity
    let max = -Infinity
    let has = false
    const include = (value: number | undefined) => {
      if (value === undefined) return
      has = true
      min = Math.min(min, value)
      max = Math.max(max, value)
    }
    for (const stack of [barStack?.current, barStack?.previous]) {
      if (!stack?.hasValues) continue
      include(stack.min)
      include(stack.max)
    }
    rows.forEach((row, rowIndex) => {
      if (row.axis !== axis || (barStack && row.type === 'bar')) return
      row.values.forEach(include)
      comp?.rows[rowIndex]?.values.forEach(include)
    })
    return { min, max, has }
  }

  const primaryExt = axisExtent('primary', primaryBarStack)
  const secondaryExt = axisExtent('secondary', secondaryBarStack)
  const hasValues = primaryExt.has || secondaryExt.has

  // With one axis in use, every annotation belongs to it. An axis without values has no scale to place one on.
  const onUsedAxis = <Item extends { axis?: ChartAxis }>(items: readonly Item[] | undefined) => items?.flatMap(item => {
    const axis: ChartAxis = hasSecondary && (item?.axis === 'secondary' || primaryRows.length === 0) ? 'secondary' : 'primary'
    return item && (axis === 'secondary' ? secondaryExt : primaryExt).has ? [{ ...item, axis }] : []
  })
  const targets = onUsedAxis(options.targets)
  const ranges = onUsedAxis(options.ranges)
  const normAnn = normalizeAnnotations(targets, ranges)
  const scaleExtent = (axis: ChartAxis, { min, max }: { min: number; max: number }) => {
    const values = [
      ...normAnn.targets.filter(target => target.axis === axis).map(({ value }) => value),
      ...normAnn.ranges.filter(range => range.axis === axis).flatMap(({ low, high }) => [low, high]),
    ]
    return { min: Math.min(min, ...values), max: Math.max(max, ...values) }
  }

  const resolvedPrimaryAxisLabel = primaryRows.length > 0
    ? options.primaryAxisLabel || (hasSecondary ? (primaryRows.length === 1 ? primaryRows[0]!.name : labels.primaryAxis) : undefined)
    : undefined
  const resolvedSecondaryAxisLabel = hasSecondary
    ? (options.secondaryAxisLabel || (secondaryRows.length === 1 ? secondaryRows[0]!.name : labels.secondaryAxis))
    : undefined

  const showAxisTitles = Boolean(hasValues && (resolvedPrimaryAxisLabel || resolvedSecondaryAxisLabel))
  const top = showAxisTitles ? 28 : 12
  const bottom = height - 28

  const primaryZero = primaryBars.length > 0 || options.zeroBaseline !== false
  const secondaryZero = secondaryBars.length > 0 || options.secondaryZeroBaseline !== false

  const primaryScale = createValueScale({
    ...scaleExtent('primary', primaryExt),
    hasValues: primaryExt.has,
    top,
    bottom,
    maxLabelWidth: width * (hasSecondary ? 0.24 : 0.35),
    zeroBaseline: primaryZero,
    formats: primaryFormats,
    explicitMin: options.min,
    explicitMax: options.max,
  })

  const secondaryScale = hasSecondary ? createValueScale({
    ...scaleExtent('secondary', secondaryExt),
    hasValues: secondaryExt.has,
    top,
    bottom,
    maxLabelWidth: width * 0.24,
    zeroBaseline: secondaryZero,
    formats: secondaryFormats,
    explicitMin: options.secondaryMin,
    explicitMax: options.secondaryMax,
  }) : undefined

  const left = hasValues && primaryExt.has ? round(Math.max(...primaryScale.labels.map(textWidth)) + 14) : 12
  const right = hasValues && secondaryScale && secondaryExt.has
    ? round(width - Math.max(...secondaryScale.labels.map(textWidth)) - 14)
    : width - 12

  const hasBars = primaryBars.length > 0 || secondaryBars.length > 0
  const band = hasBars || count < 2
  const step = band ? (right - left) / Math.max(1, count) : (right - left) / (count - 1)
  const xAt = (index: number) => (band ? left + step * (index + 0.5) : left + step * index)
  const yFor = (axis: ChartAxis) => (axis === 'secondary' && secondaryScale ? secondaryScale.y : primaryScale.y)
  const baselineFor = (axis: ChartAxis) => (axis === 'secondary' && secondaryScale ? secondaryScale.baseline : primaryScale.baseline)
  const fmtFor = (axis: ChartAxis) => (axis === 'secondary' ? secondaryFormats : primaryFormats)

  const textures = new ChartTextures(safeId(id))
  const marks: ChartMark[] = []
  const keyMarks: ChartMark[][] = Array.from({ length: rows.length })
  const comparisonKeyMarks: (ChartMark[] | undefined)[] = Array.from({ length: rows.length })

  const annotations = hasValues
    ? buildAnnotations(targets, ranges, {
        left,
        right,
        yPrimary: primaryScale.y,
        ySecondary: secondaryScale?.y,
        formatPrimary: primaryFormats.value,
        formatSecondary: secondaryFormats.value,
        labels,
      })
    : { behindMarks: [], aboveMarks: [], legend: [], readoutRows: [], readoutText: [], tableColumns: [] }

  marks.push(...annotations.behindMarks)

  // Draw bars first (behind lines)
  const allBars = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.type === 'bar')
  if (allBars.length > 0 && hasValues) {
    if (barLayout === 'grouped') {
      const slots = allBars.flatMap(({ row, index }) => {
        const cmpRow = comp?.rows[index]
        return cmpRow
          ? [{ kind: 'cmp' as const, index, row: cmpRow, axis: row.axis! }, { kind: 'cur' as const, index, row, axis: row.axis! }]
          : [{ kind: 'cur' as const, index, row, axis: row.axis! }]
      })
      const gap = slots.length > 1 ? 2 : 0
      const barWidth = clamp((step * 0.78 - gap * (slots.length - 1)) / Math.max(1, slots.length), 1, 24)
      const group = barWidth * slots.length + gap * (slots.length - 1)
      slots.forEach((slot, slotIndex) => {
        const yFn = yFor(slot.axis)
        const base = baselineFor(slot.axis)
        const d = slot.row.values.flatMap((value, index) => {
          if (value === undefined || value === 0) return []
          return [barPath(xAt(index) - group / 2 + slotIndex * (barWidth + gap), barWidth, base, yFn(value))]
        }).join('')
        if (d) {
          marks.push(...textures.fill(
            slot.kind === 'cmp' ? 'comparison-bar' : 'bar',
            slot.kind === 'cmp' ? `cmp-${slot.index}` : String(slot.index),
            slot.row.style,
            d,
          ))
        }
      })
    } else {
      const stacks = ([['primary', primaryBars, primaryBarStack], ['secondary', secondaryBars, secondaryBarStack]] as const)
        .flatMap(([axis, items, data]) => [
          ...(data?.previous ? [{ axis, items, data: data.previous, previous: true }] : []),
          ...(data ? [{ axis, items, data: data.current, previous: false }] : []),
        ])
      const gap = stacks.length > 1 ? 3 : 0
      const barWidth = clamp((step * 0.72 - gap * (stacks.length - 1)) / Math.max(1, stacks.length), 2, 32)
      const group = barWidth * stacks.length + gap * (stacks.length - 1)
      stacks.forEach(({ axis, items, data, previous }, column) => {
        const yFn = yFor(axis)
        items.forEach(({ row, index: rowIndex }, position) => {
          const d = data.segments[position]!.flatMap((segment, index) => {
            if (!segment?.visible) return []
            const x = xAt(index) - group / 2 + column * (barWidth + gap)
            return [barPath(x, barWidth, yFn(segment.start), yFn(segment.end), segment.outer, 0)]
          }).join('')
          if (d) marks.push(...textures.fill(previous ? 'comparison-bar' : 'bar', previous ? `cmp-${rowIndex}` : String(rowIndex), row.style, d))
        })
      })
    }
  }
  allBars.forEach(({ row, index }) => {
    keyMarks[index] = textures.swatch('bar', 'key', row.style)
    if (comp?.rows[index]) comparisonKeyMarks[index] = textures.swatch('comparison-bar', 'key-cmp', row.style)
  })

  // Draw lines on top of bars
  const allLines = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.type === 'line')
  if (hasValues) {
    allLines.forEach(({ row, index }) => {
      const cmpRow = comp?.rows[index]
      const linePlot = { x: xAt, y: yFor(row.axis!), step }
      if (cmpRow) marks.push(...drawLineSeries(cmpRow, `cmp-${index}`, linePlot, true))
      marks.push(...drawLineSeries(row, String(index), linePlot, false))
    })
  }
  allLines.forEach(({ row, index }) => {
    keyMarks[index] = lineKeyMarks(row.style, false)
    if (comp?.rows[index]) comparisonKeyMarks[index] = lineKeyMarks(row.style, true)
  })

  marks.push(...annotations.aboveMarks)

  const cellFor = (axis: ChartAxis, value: number | undefined) =>
    (value === undefined ? labels.missing : fmtFor(axis).value(value))

  const axisColumnName = (row: Row) => {
    if (!hasSecondary) return row.name
    const axisLabel = row.axis === 'secondary' ? resolvedSecondaryAxisLabel : resolvedPrimaryAxisLabel
    if (!axisLabel || row.name.toLowerCase().includes(axisLabel.toLowerCase())) return row.name
    return `${row.name} (${axisLabel})`
  }

  const axisTexts: ChartText[] = hasValues ? [
    ...(primaryExt.has ? primaryScale.ticks.values.map((value, index): ChartText => ({
      key: `primary-${index}`, x: left - 8, y: round(primaryScale.y(value) + 4), text: primaryScale.labels[index]!, anchor: 'end',
    })) : []),
    ...(secondaryScale && secondaryExt.has ? secondaryScale.ticks.values.map((value, index): ChartText => ({
      key: `secondary-${index}`, x: right + 8, y: round(secondaryScale.y(value) + 4), text: secondaryScale.labels[index]!, anchor: 'start',
    })) : []),
    ...(showAxisTitles && resolvedPrimaryAxisLabel ? [{
      key: 'primary-title', x: left, y: 14, text: truncate(resolvedPrimaryAxisLabel, Math.max(40, (right - left) * 0.48)), anchor: 'start' as const, role: 'title' as const,
    }] : []),
    ...(showAxisTitles && resolvedSecondaryAxisLabel ? [{
      key: 'secondary-title', x: right, y: 14, text: truncate(resolvedSecondaryAxisLabel, Math.max(40, (right - left) * 0.48)), anchor: 'end' as const, role: 'title' as const,
    }] : []),
    ...categoryAxis(names, { left, right, x: xAt, step }, height - 8),
  ] : []

  const hasComparison = Boolean(comp?.rows.some(Boolean))
  const legend: ChartKey[] = options.hideLegend
    ? []
    : (rows.length > 1 || annotations.legend.length > 0 || hasComparison)
        ? [
            ...rows.flatMap((row, index): ChartKey[] => {
              const items: ChartKey[] = [{ key: String(index), label: axisColumnName(row), marks: keyMarks[index]! }]
              const cmpMarks = comparisonKeyMarks[index]
              const cmpName = comp?.rowNames[index]
              if (cmpMarks && cmpName) items.push({ key: `cmp-${index}`, label: cmpName, marks: cmpMarks })
              return items
            }),
            ...annotations.legend,
          ]
        : []

  const table: ChartTable | undefined = rows.length && count ? {
    caption: options.label,
    columns: [
      labels.category,
      ...rows.flatMap((row, rowIndex) => {
        const header = axisColumnName(row)
        const cols = [header]
        const cmpName = comp?.rowNames[rowIndex]
        if (cmpName) cols.push(cmpName, rows.length === 1 ? labels.change : `${row.name} ${labels.change}`)
        return cols
      }),
      ...annotations.tableColumns.map(({ header }) => header),
    ],
    rows: names.map((header, index) => {
      const prevCat = comp?.categories?.[index]
      const rowHeader = prevCat ? labels.compareTitle(header, prevCat) : header
      const cells: string[] = []
      rows.forEach((row, rowIndex) => {
        const curVal = row.values[index]
        cells.push(cellFor(row.axis!, curVal))
        const cmpRow = comp?.rows[rowIndex]
        if (cmpRow) {
          const prevVal = cmpRow.values[index]
          cells.push(cellFor(row.axis!, prevVal))
          const delta = compareValue(curVal, prevVal, fmtFor(row.axis!))
          cells.push(delta ? delta.text : '–')
        }
      })
      for (const col of annotations.tableColumns) cells.push(col.value)
      return { key: String(index), header: rowHeader, cells }
    }),
  } : undefined

  const gridScale = primaryExt.has ? primaryScale : secondaryScale!

  return {
    ...frame(options, id, labels, {
      type: 'combo',
      series: rows.length,
      points: count,
      ...(primaryExt.has && { min: primaryFormats.value(primaryExt.min), max: primaryFormats.value(primaryExt.max) }),
      ...(hasSecondary && secondaryExt.has && {
        secondaryMin: secondaryFormats.value(secondaryExt.min),
        secondaryMax: secondaryFormats.value(secondaryExt.max),
        primaryAxisLabel: resolvedPrimaryAxisLabel,
        secondaryAxisLabel: resolvedSecondaryAxisLabel,
      }),
    }),
    width,
    height,
    patterns: textures.patterns,
    grid: hasValues ? gridScale.ticks.values.map((value, index) => ({
      key: String(index), d: `M${left} ${round(gridScale.y(value))}H${right}`, baseline: value === 0,
    })) : [],
    axis: axisTexts,
    marks,
    legend,
    empty: hasValues ? undefined : labels.empty,
    table,
    plot: hasValues ? {
      left, top, right, bottom, band,
      min: primaryExt.min, max: primaryExt.max, secondaryMin: secondaryExt.min, secondaryMax: secondaryExt.max,
    } : undefined,
    count: hasValues ? count : 0,
    lastIndex: hasValues ? count - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyPoint(labels.empty)
      const index = clamp(requested, 0, count - 1)
      const prevCat = comp?.categories?.[index]
      const title = prevCat ? labels.compareTitle(names[index]!, prevCat) : names[index]!
      const tooltipRows: ChartKey[] = []
      const spokenParts: string[] = []

      rows.forEach((row, rowIndex) => {
        const curVal = row.values[index]
        const curText = cellFor(row.axis!, curVal)
        const displayName = axisColumnName(row)
        tooltipRows.push({ key: String(rowIndex), label: displayName, value: curText, marks: keyMarks[rowIndex]! })

        const cmpRow = comp?.rows[rowIndex]
        const cmpName = comp?.rowNames[rowIndex]
        if (cmpRow && cmpName) {
          const prevVal = cmpRow.values[index]
          const prevText = cellFor(row.axis!, prevVal)
          const delta = compareValue(curVal, prevVal, fmtFor(row.axis!))
          tooltipRows.push({ key: `cmp-${rowIndex}`, label: cmpName, value: prevText, marks: comparisonKeyMarks[rowIndex] ?? [] })
          if (delta) {
            tooltipRows.push({
              key: `diff-${rowIndex}`,
              label: rows.length === 1 ? labels.change : `${row.name} ${labels.change}`,
              value: delta.text,
              marks: [],
            })
          }
          spokenParts.push(`${displayName} ${curText} (${cmpName} ${prevText}${delta ? `, ${labels.change} ${delta.text}` : ''})`)
        } else {
          spokenParts.push(rows.length === 1 ? curText : `${displayName} ${curText}`)
        }
      })

      tooltipRows.push(...annotations.readoutRows)
      spokenParts.push(...annotations.readoutText)

      const x = xAt(index)
      const colLeft = round(x - step / 2)
      const highlight = hasBars
        ? `M${colLeft} ${top}H${round(colLeft + step)}V${bottom}H${colLeft}Z`
        : `M${round(x)} ${top}V${bottom}`

      const pointMarks: ChartMark[] = allLines.flatMap(({ row, index: rowIndex }): ChartMark[] => {
        const value = row.values[index]
        const yFn = yFor(row.axis!)
        const active: ChartMark[] = []
        const cmpVal = comp?.rows[rowIndex]?.values[index]
        if (cmpVal !== undefined) {
          active.push({ key: `cmp-${rowIndex}`, kind: 'comparison-marker', color: row.style.color, d: markerPath(row.style.shape, x, yFn(cmpVal), 5) })
        }
        if (value !== undefined) {
          active.push({ key: String(rowIndex), kind: 'marker', color: row.style.color, d: markerPath(row.style.shape, x, yFn(value), 6) })
        }
        return active
      })

      return {
        title,
        valueText: `${title}: ${spokenParts.join(', ')}`,
        rows: tooltipRows,
        highlight,
        marks: pointMarks,
        left: `${round((x / width) * 100)}%`,
        top: `${round((top / height) * 100)}%`,
        side: x > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: x => {
      if (!hasValues || x < 0 || x > width) return undefined
      return clamp(band ? Math.floor((x - left) / step) : Math.round((x - left) / step), 0, count - 1)
    },
  }
}

// ── Shared scale & small multiples ─────────────────────────

/** Compute one unified value-axis domain across several panels so they share a single scale. */
export function sharedChartDomain(
  panels: readonly Pick<SmallMultiplesPanel, 'series' | 'targets' | 'ranges' | 'comparison'>[],
  options: {
    type?: 'line' | 'bar' | 'area'
    layout?: BarChartLayout
    stacked?: boolean
    zeroBaseline?: boolean
    min?: number
    max?: number
    targets?: readonly ChartTargetLine[]
    ranges?: readonly ChartMarkedRange[]
  } = {},
): { min: number; max: number } | undefined {
  const type = options.type ?? 'line'
  const barLayout: BarChartLayout = type === 'bar'
    ? (options.layout === 'stacked' || options.layout === 'percent' ? options.layout : 'grouped')
    : 'grouped'
  const isStacked = (type === 'bar' && barLayout !== 'grouped') || (type === 'area' && options.stacked === true)
  const isPercent = type === 'bar' && barLayout === 'percent'

  let min = Infinity
  let max = -Infinity
  let hasValues = false

  for (const panel of panels) {
    const series = panel.series ?? []
    const compSeries = pairedSeries(panel.comparison, series.length)
    const count = Math.max(0, ...series.map(s => s.values.length), ...compSeries.map(s => s.values.length))
    if (isStacked) {
      const normalized = series.map(s => ({ values: Array.from({ length: count }, (_, i) => (isValue(s.values[i]) ? s.values[i] : undefined)) }))
      const stacked = stackSeries(normalized, count, isPercent ? 'percent' : 'stacked')
      if (stacked.hasValues) {
        hasValues = true
        min = Math.min(min, stacked.min)
        max = Math.max(max, stacked.max)
      }
      if (compSeries.length) {
        const compNorm = compSeries.map(s => ({ values: Array.from({ length: count }, (_, i) => (isValue(s.values[i]) ? s.values[i] : undefined)) }))
        const compStacked = stackSeries(compNorm, count, isPercent ? 'percent' : 'stacked')
        if (compStacked.hasValues) {
          hasValues = true
          min = Math.min(min, compStacked.min)
          max = Math.max(max, compStacked.max)
        }
      }
    } else {
      for (const s of [...series, ...compSeries]) {
        for (const value of s.values) {
          if (!isValue(value)) continue
          hasValues = true
          min = Math.min(min, value)
          max = Math.max(max, value)
        }
      }
    }
    if (!isPercent) {
      const panelAnn = normalizeAnnotations(panel.targets, panel.ranges)
      for (const target of panelAnn.targets) { min = Math.min(min, target.value); max = Math.max(max, target.value) }
      for (const range of panelAnn.ranges) { min = Math.min(min, range.low); max = Math.max(max, range.high) }
    }
  }

  if (!hasValues) return undefined
  if (isPercent) return { min: 0, max: 1 }

  const sharedAnn = normalizeAnnotations(options.targets, options.ranges)
  for (const target of sharedAnn.targets) { min = Math.min(min, target.value); max = Math.max(max, target.value) }
  for (const range of sharedAnn.ranges) { min = Math.min(min, range.low); max = Math.max(max, range.high) }

  const zero = type === 'bar' || (type === 'area' && options.stacked === true) || options.zeroBaseline !== false
  if (zero) {
    min = Math.min(0, min)
    max = Math.max(0, max)
  }
  if (isValue(options.min)) min = Math.min(min, options.min)
  if (isValue(options.max)) max = Math.max(max, options.max)
  return { min, max }
}

/** Several small charts sharing one value scale, with consistent series identity and optional shared legend. */
export function smallMultiplesView(options: SmallMultiplesOptions, id: string): SmallMultiplesView {
  const labels = resolveLabels(options)
  const type = options.type === 'bar' || options.type === 'area' ? options.type : 'line'
  const panels = options.panels ?? []
  const base = safeId(id)
  const height = dimension(options.height, 180, 120)
  const minPanelWidth = dimension(options.minPanelWidth, 240, 140)
  const domain = sharedChartDomain(panels, {
    type,
    layout: options.layout,
    stacked: options.stacked,
    zeroBaseline: options.zeroBaseline,
    min: options.min,
    max: options.max,
    targets: options.targets,
    ranges: options.ranges,
  })

  // Assign consistent palette slots to matching series names across all panels.
  const colorByName = new Map<string, ChartColor>()
  const usedSlots = new Set<ChartColor>()
  for (const panel of panels) {
    for (const series of panel.series ?? []) {
      if (series.color && Number.isInteger(series.color) && series.color >= 1 && series.color <= 8 && !colorByName.has(series.name)) {
        colorByName.set(series.name, series.color)
        usedSlots.add(series.color)
      }
    }
  }
  for (const panel of panels) {
    for (const series of panel.series ?? []) {
      if (colorByName.has(series.name)) continue
      const next = ([1, 2, 3, 4, 5, 6, 7, 8] as const).find(slot => !usedSlots.has(slot))
      if (next) {
        colorByName.set(series.name, next)
        usedSlots.add(next)
      }
    }
  }

  const withConsistentColors = (series: readonly ChartSeries[]) =>
    series.map(item => ({ ...item, color: item.color ?? colorByName.get(item.name) }))

  // Hoist a shared legend when every panel has the exact same series names and no panel-only annotations/comparisons.
  const firstNames = panels[0]?.series.map(s => s.name) ?? []
  const sameSeries = panels.length > 1
    && firstNames.length > 0
    && panels.every(panel =>
      panel.series.length === firstNames.length
      && panel.series.every((s, idx) => s.name === firstNames[idx])
      && !panel.targets?.length
      && !panel.ranges?.length
      && !panel.comparison?.series.length,
    )

  const sharedTargets = options.targets ?? []
  const sharedRanges = options.ranges ?? []
  const panelView = (panel: SmallMultiplesPanel, hideLegend: boolean, panelId: string, width?: number) => {
    const panelOptions: LineChartOptions = {
      label: panel.label,
      description: panel.description,
      categories: options.categories,
      series: withConsistentColors(panel.series ?? []),
      height,
      min: domain?.min,
      max: domain?.max,
      targets: [...sharedTargets, ...(panel.targets ?? [])],
      ranges: [...sharedRanges, ...(panel.ranges ?? [])],
      comparison: panel.comparison,
      hideLegend,
      zeroBaseline: options.zeroBaseline,
      locale: options.locale,
      i18n: options.i18n,
      formatValue: options.formatValue,
      labels: options.labels,
    }
    if (type === 'bar') return barChartView({ ...panelOptions, layout: options.layout }, panelId, width)
    if (type === 'area') return areaChartView({ ...panelOptions, stacked: options.stacked }, panelId, width)
    return lineChartView(panelOptions, panelId, width)
  }

  // A panel without values does not draw the shared targets, so it cannot stand for the others.
  const sample = sameSeries
    ? panels.find(panel => sharedChartDomain([panel], { type, layout: options.layout, stacked: options.stacked })) ?? panels[0]
    : undefined
  const shared = sample && panelView(sample, false, `${id}-shared`)
  const sharedLegend = shared?.legend ?? []

  const keys = new Set<string>()
  const uniqueKey = (wanted: string) => {
    let key = wanted
    for (let copy = 2; keys.has(key); copy++) key = `${wanted}-${copy}`
    keys.add(key)
    return key
  }

  return {
    label: options.label,
    description: options.description || undefined,
    hideLabel: options.hideLabel === true,
    titleId: `${base}-title`,
    descriptionId: `${base}-description`,
    domain,
    legend: sharedLegend,
    patterns: sharedLegend.length > 0 ? shared!.patterns : [],
    empty: panels.length > 0 ? undefined : labels.empty,
    minPanelWidth,
    panels: panels.map((panel, index) => ({
      key: uniqueKey(panel.key ?? String(index)),
      create: (panelId, width) => panelView(panel, sharedLegend.length > 0, panelId, width),
    })),
  }
}

// ── Donut ──────────────────────────────────────────────────

export const TURN = Math.PI * 2

export function ringPath(center: number, outer: number, inner: number, start: number, end: number): string {
  const at = (angle: number, radius: number) =>
    `${round(center + Math.sin(angle) * radius)} ${round(center - Math.cos(angle) * radius)}`
  const arc = (radius: number, angle: number, large: boolean, clockwise: boolean) =>
    `A${round(radius)} ${round(radius)} 0 ${large ? 1 : 0} ${clockwise ? 1 : 0} ${at(angle, radius)}`
  if (end - start >= TURN) {
    const half = Math.PI
    return `M${at(0, outer)}${arc(outer, half, true, true)}${arc(outer, 0, true, true)}ZM${at(0, inner)}${
      arc(inner, half, true, false)}${arc(inner, 0, true, false)}Z`
  }
  // A 2px gap separates slices; a slice thinner than the gap keeps half of its width.
  const outerPad = Math.min(1 / outer, (end - start) / 4)
  const innerPad = Math.min(1 / inner, (end - start) / 4)
  const large = end - start > Math.PI
  return `M${at(start + outerPad, outer)}${arc(outer, end - outerPad, large, true)}L${at(end - innerPad, inner)}${
    arc(inner, start + innerPad, large, false)}Z`
}

/** Shares of a total. Only positive values take part in the ring. */
export function donutChartView(options: DonutChartOptions, id: string): ChartView {
  const labels = resolveLabels(options)
  const formats = numberFormats(options)
  const percent = new Intl.NumberFormat(options.locale || options.i18n?.locale || 'en-US', { style: 'percent', maximumFractionDigits: 1 })
  const size = dimension(options.size, 240, 120)
  const center = size / 2
  const outer = center - 8
  const inner = outer * 0.64
  const textures = new ChartTextures(safeId(id))

  const styles = chartIdentities((options.items ?? []).map(({ color }) => color))
  const items = (options.items ?? []).map((item, index) => {
    const value = isValue(item.value) ? item.value : undefined
    return { label: item.label, value, positive: Math.max(0, value ?? 0), style: styles[index]! }
  })
  const total = items.reduce((sum, { positive }) => sum + positive, 0)
  // Scaling by the largest value keeps shares finite even if the total overflows.
  const largest = Math.max(0, ...items.map(({ positive }) => positive))
  const scaledTotal = largest ? items.reduce((sum, { positive }) => sum + positive / largest, 0) : 0

  let angle = 0
  const entries = items.map(({ label, value, positive, style }, index) => {
    const share = scaledTotal ? positive / largest / scaledTotal : 0
    const start = angle
    angle += share * TURN
    const d = share ? ringPath(center, outer, inner, start, share === 1 ? start + TURN : angle) : ''
    return {
      key: String(index),
      label,
      start,
      end: angle,
      hasShare: share > 0,
      value: value === undefined ? labels.missing : formats.value(value),
      // A negative or missing value has no share of the whole; zero has an empty one.
      share: value === undefined || value < 0 || !scaledTotal ? '–' : percent.format(share),
      marks: d ? textures.fill('slice', String(index), style, d) : [],
      keyMarks: textures.swatch('slice', 'key', style),
    }
  })
  const hasValues = scaledTotal > 0
  const showTotal = hasValues && options.hideTotal !== true

  return {
    ...frame(options, id, labels, { type: 'donut', series: 1, points: items.length, ...(showTotal && { total: formats.value(total) }) }),
    width: size,
    height: size,
    patterns: textures.patterns,
    grid: [],
    axis: [],
    marks: entries.flatMap(({ marks }) => marks),
    legend: entries.map(({ key, label, value, keyMarks }) => ({ key, label, value, marks: keyMarks })),
    center: showTotal ? { label: labels.total, value: formats.value(total) } : undefined,
    empty: hasValues ? undefined : labels.empty,
    table: entries.length ? {
      caption: options.label,
      columns: [labels.category, labels.value, labels.share],
      rows: entries.map(({ key, label, value, share }) => ({ key, header: label, cells: [value, share] })),
    } : undefined,
    count: hasValues ? entries.length : 0,
    lastIndex: hasValues ? entries.length - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyPoint(labels.empty)
      const entry = entries[clamp(requested, 0, entries.length - 1)]!
      const ring = entry.end - entry.start >= TURN ? TURN : entry.end - entry.start
      return {
        title: entry.label,
        valueText: `${entry.label}: ${entry.value}${entry.hasShare ? `, ${entry.share}` : ''}`,
        rows: [{ key: entry.key, label: entry.hasShare ? entry.share : '', value: entry.value, marks: entry.keyMarks }],
        highlight: entry.hasShare ? ringPath(center, outer + 6, outer + 3, entry.start, entry.start + ring) : '',
        marks: [],
        left: '50%',
        top: '50%',
        side: 'center',
      }
    },
    indexAt: (x, y) => {
      const radius = Math.hypot(x - center, y - center)
      if (!hasValues || radius > outer + 6) return undefined
      if (radius < inner) return null
      const position = (Math.atan2(x - center, center - y) + TURN) % TURN
      const slices = entries.filter(({ hasShare }) => hasShare)
      return Number((slices.find(({ end }) => position < end) ?? slices.at(-1)!).key)
    },
  }
}
