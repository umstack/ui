import type { I18nContextValue } from './i18n/context.js'
import { decimalPlaces } from './number-input.js'

/** Palette slot (`--um-chart-1` to `--um-chart-8`). Set it to keep a series' color when others are filtered out. */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type ChartValue = number | null | undefined

export interface ChartSummary {
  type: 'line' | 'bar' | 'donut' | 'sparkline' | 'heatmap' | 'calendar'
  /** Number of plotted series, or rows of a heatmap; 1 for a donut, sparkline, and calendar. */
  series: number
  /** Number of categories, donut items, sparkline values, heatmap columns, or calendar days. */
  points: number
  /** Formatted extremes; absent without values and in a donut. */
  min?: string
  max?: string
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
  /** Legend text of a color step that covers several values. */
  range: (from: string, to: string) => string
  summary: (summary: ChartSummary) => string
}

export interface ChartOptions {
  /** Accessible name and visible title. */
  label: string
  description?: string
  /** Hide the title and description visually, for example when a card heading already shows them. */
  hideLabel?: boolean
  /** Number locale. Defaults to `en-US` on both server and client, so hydration matches. */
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

export interface CartesianChartOptions extends ChartOptions {
  categories: readonly string[]
  series: readonly ChartSeries[]
  /** Height in pixels, 280 by default. The width follows the container. */
  height?: number
}

export interface LineChartOptions extends CartesianChartOptions {
  /** Start the value axis at zero (default). Set `false` to fit the axis to the data. */
  zeroBaseline?: boolean
}

export type BarChartOptions = CartesianChartOptions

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
  kind: 'line' | 'marker' | 'bar' | 'slice' | 'texture' | 'dot' | 'cell' | 'zero' | 'missing' | 'outline'
  /** `data-color` value: the palette slot, or `other` past the eighth series. */
  color: string
  d: string
  /** Reference to a texture pattern; other marks are painted by CSS. */
  fill?: string
  /** `data-level` value of a heatmap cell: 1 (lightest) to 6 (full color). */
  level?: number
}

export interface ChartPattern { id: string; size: number; d: string }
export interface ChartText { key: string; x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' }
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
  // Spaces keep a minus apart from the dash.
  range: (from, to) => (/^[-−]/.test(from) || /^[-−]/.test(to) ? `${from} – ${to}` : `${from}–${to}`),
  summary: ({ type, series, points, min, max, total, missing, first, last }) => {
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
    return `${type === 'line' ? 'Line' : 'Bar'} chart with ${count(series, 'series', 'series')} and ${
      count(points, 'category', 'categories')}${values}`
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
  let low = min
  let high = max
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
  if (!(start <= low && end >= high && Number.isFinite(start) && Number.isFinite(end))) return { values: [low, high], step: 0 }
  return { values, step }
}

export function numberFormats(options: ChartOptions) {
  if (options.formatValue) return { value: options.formatValue, tick: () => options.formatValue! }
  const locale = options.locale || options.i18n?.locale || 'en-US'
  const value = new Intl.NumberFormat(locale, { maximumSignificantDigits: 15 })
  return {
    value: (number: number) => value.format(number),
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
function markerPath(shape: number, x: number, y: number, radius: number): string {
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

interface Identity { color: string; shape: number }

/**
 * Assigned colors win, and the others keep the slot of their position if it is free. Past the palette a series
 * turns neutral. Shapes stay unique for sixteen series, also when a color is assigned twice.
 */
function identities(colors: (ChartColor | undefined)[]): Identity[] {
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

class Textures {
  private readonly used = new Map<number, ChartPattern>()
  constructor(private readonly id: string) {}

  /** A filled area plus its texture. */
  fill(kind: 'bar' | 'slice', key: string, { color, shape }: Identity, d: string): ChartMark[] {
    const mark: ChartMark = { key, kind, color, d }
    if (shape === 0) return [mark]
    const id = `${this.id}-texture-${shape}`
    if (!this.used.has(shape)) this.used.set(shape, { id, ...textures[shape]! })
    return [mark, { key: `${key}-texture`, kind: 'texture', color, d, fill: `url(#${id})` }]
  }

  /** The matching key symbol. */
  swatch(kind: 'bar' | 'slice', key: string, style: Identity): ChartMark[] {
    return this.fill(kind, key, style, 'M4 1H12A3 3 0 0 1 15 4V12A3 3 0 0 1 12 15H4A3 3 0 0 1 1 12V4A3 3 0 0 1 4 1Z')
  }

  get patterns() { return [...this.used.values()] }
}

// ── Shared frame ───────────────────────────────────────────

/** Framework ids may hold characters that `url(#…)` cannot. */
const safeId = (id: string) => `chart-${id.replace(/[^\w-]/g, '_')}`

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
        range: defaultLabels.range,
        summary: ({ type, series, points, min, max, total, missing, first, last }) => {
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
          return type === 'line'
            ? i18n.t('chart.summaryLine', 'Line chart with {series} and {categories}{values}', { series: seriesText, categories: categoriesText, values })
            : i18n.t('chart.summaryBar', 'Bar chart with {series} and {categories}{values}', { series: seriesText, categories: categoriesText, values })
        },
      }
  for (const [key, value] of Object.entries(options.labels ?? {})) {
    if (value !== undefined) Object.assign(labels, { [key]: value })
  }
  return labels
}

export const emptyPoint = (valueText: string): ChartPoint => ({ valueText, title: '', rows: [], highlight: '', marks: [], left: '0%', top: '0%', side: 'start' })

// ── Line and bar ───────────────────────────────────────────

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

interface Row { style: Identity; name: string; values: (number | undefined)[] }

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

/** Column with a rounded data end and a square end on the baseline. */
function barPath(x: number, width: number, baseline: number, value: number): string {
  const up = value <= baseline
  const height = Math.max(1, Math.abs(value - baseline))
  const end = up ? baseline - height : baseline + height
  const radius = Math.min(4, width / 2, height)
  const inner = up ? end + radius : end - radius
  return `M${round(x)} ${round(baseline)}V${round(inner)}Q${round(x)} ${round(end)} ${round(x + radius)} ${round(end)}H${
    round(x + width - radius)}Q${round(x + width)} ${round(end)} ${round(x + width)} ${round(inner)}V${round(baseline)}Z`
}

interface Drawing {
  marks: ChartMark[]
  patterns: ChartPattern[]
  keyMarks: ChartMark[][]
  highlight: (index: number) => string
  pointMarks: (index: number) => ChartMark[]
}

function drawLines(rows: Row[], plot: Plot): Drawing {
  const marks: ChartMark[] = []
  // Dense lines keep one marker per 32px; gaps on both sides always leave a visible point.
  const stride = Math.max(1, Math.ceil(32 / Math.max(plot.step, 1)))
  rows.forEach(({ style, values }, row) => {
    let d = ''
    let drawing = false
    values.forEach((value, index) => {
      if (value === undefined) { drawing = false; return }
      d += `${drawing ? 'L' : 'M'}${round(plot.x(index))} ${round(plot.y(value))}`
      drawing = true
    })
    if (!d) return
    marks.push({ key: `${row}-line`, kind: 'line', color: style.color, d })
    const markers = values.flatMap((value, index) => {
      if (value === undefined) return []
      const alone = values[index - 1] === undefined && values[index + 1] === undefined
      return alone || index % stride === 0 ? [markerPath(style.shape, plot.x(index), plot.y(value), 4)] : []
    })
    if (markers.length) marks.push({ key: `${row}-markers`, kind: 'marker', color: style.color, d: markers.join('') })
  })
  return {
    marks,
    patterns: [],
    keyMarks: rows.map(({ style }) => [
      { key: 'line', kind: 'line', color: style.color, d: `M0 ${KEY_CENTER}H16` },
      { key: 'marker', kind: 'marker', color: style.color, d: markerPath(style.shape, KEY_CENTER, KEY_CENTER, 4) },
    ]),
    highlight: index => `M${round(plot.x(index))} ${plot.top}V${plot.bottom}`,
    pointMarks: index => rows.flatMap(({ style, values }, row): ChartMark[] => {
      const value = values[index]
      return value === undefined ? [] : [{
        key: String(row), kind: 'marker', color: style.color, d: markerPath(style.shape, plot.x(index), plot.y(value), 6),
      }]
    }),
  }
}

function drawBars(rows: Row[], plot: Plot, id: string): Drawing {
  const textures = new Textures(id)
  const gap = rows.length > 1 ? 2 : 0
  const width = clamp((plot.step * 0.8 - gap * (rows.length - 1)) / rows.length, 1, 24)
  const group = width * rows.length + gap * (rows.length - 1)
  const marks = rows.flatMap(({ style, values }, row) => {
    const d = values.flatMap((value, index) => {
      if (value === undefined || value === 0) return []
      return [barPath(plot.x(index) - group / 2 + row * (width + gap), width, plot.baseline, plot.y(value))]
    }).join('')
    return d ? textures.fill('bar', String(row), style, d) : []
  })
  const keyMarks = rows.map(({ style }) => textures.swatch('bar', 'key', style))
  return {
    marks,
    keyMarks,
    patterns: textures.patterns,
    highlight: index => {
      const left = round(plot.x(index) - plot.step / 2)
      return `M${left} ${plot.top}H${round(left + plot.step)}V${plot.bottom}H${left}Z`
    },
    pointMarks: () => [],
  }
}

function cartesianView(type: 'line' | 'bar', options: LineChartOptions, id: string, measuredWidth?: number): ChartView {
  const labels = resolveLabels(options)
  const formats = numberFormats(options)
  const width = dimension(measuredWidth, DEFAULT_WIDTH, 120)
  const height = dimension(options.height, 280, 120)
  const series = options.series ?? []
  const count = Math.max(options.categories?.length ?? 0, ...series.map(({ values }) => values.length))
  const names = Array.from({ length: count }, (_, index) => options.categories?.[index] ?? String(index + 1))
  const styles = identities(series.map(({ color }) => color))
  const rows: Row[] = series.map(({ name, values }, index) => ({
    name,
    style: styles[index]!,
    values: names.map((_, point) => { const value = values[point]; return isValue(value) ? value : undefined }),
  }))

  let min = Infinity
  let max = -Infinity
  for (const { values } of rows) {
    for (const value of values) {
      if (value === undefined) continue
      min = Math.min(min, value)
      max = Math.max(max, value)
    }
  }
  const hasValues = min <= max
  const zero = type === 'bar' || options.zeroBaseline !== false
  const top = 12
  const bottom = height - 28
  const ticks = chartTicks(
    hasValues ? (zero ? Math.min(0, min) : min) : 0,
    hasValues ? (zero ? Math.max(0, max) : max) : 1,
    clamp(Math.floor((bottom - top) / 48), 2, 8),
  )
  const formatTick = formats.tick(ticks)
  const tickLabels = ticks.values.map(value => truncate(formatTick(value), width * 0.35))
  const left = hasValues ? round(Math.max(...tickLabels.map(textWidth)) + 14) : 12
  const right = width - 12
  const low = ticks.values[0]!
  const high = ticks.values.at(-1)!
  // Halving first keeps an extreme span finite.
  const scale = Number.isFinite(high - low) ? 1 : 0.5
  const y = (value: number) => bottom - ((value * scale - low * scale) / (high * scale - low * scale)) * (bottom - top)
  const band = type === 'bar' || count < 2
  const step = band ? (right - left) / Math.max(1, count) : (right - left) / (count - 1)
  const plot: Plot = {
    left, right, top, bottom, step, y,
    x: index => (band ? left + step * (index + 0.5) : left + step * index),
    baseline: y(clamp(0, low, high)),
  }
  const drawing = type === 'line' ? drawLines(rows, plot) : drawBars(rows, plot, safeId(id))
  const cell = (value: number | undefined) => (value === undefined ? labels.missing : formats.value(value))

  return {
    ...frame(options, id, labels, {
      type, series: rows.length, points: count,
      ...(hasValues && { min: formats.value(min), max: formats.value(max) }),
    }),
    width,
    height,
    patterns: drawing.patterns,
    grid: hasValues ? ticks.values.map((value, index) => ({
      key: String(index), d: `M${left} ${round(y(value))}H${right}`, baseline: value === 0,
    })) : [],
    axis: hasValues ? [
      ...ticks.values.map((value, index): ChartText => ({
        key: `value-${index}`, x: left - 8, y: round(y(value) + 4), text: tickLabels[index]!, anchor: 'end',
      })),
      ...categoryAxis(names, plot, height - 8),
    ] : [],
    marks: drawing.marks,
    legend: rows.length > 1 ? rows.map(({ name }, index) => ({ key: String(index), label: name, marks: drawing.keyMarks[index]! })) : [],
    empty: hasValues ? undefined : labels.empty,
    table: rows.length && count ? {
      caption: options.label,
      columns: [labels.category, ...rows.map(({ name }) => name)],
      rows: names.map((header, index) => ({ key: String(index), header, cells: rows.map(({ values }) => cell(values[index])) })),
    } : undefined,
    count: hasValues ? count : 0,
    lastIndex: hasValues ? count - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyPoint(labels.empty)
      const index = clamp(requested, 0, count - 1)
      const values = rows.map(row => cell(row.values[index]))
      const x = plot.x(index)
      return {
        title: names[index]!,
        valueText: `${names[index]}: ${rows.length === 1 ? values[0] : rows.map(({ name }, row) => `${name} ${values[row]}`).join(', ')}`,
        rows: rows.map(({ name }, row) => ({ key: String(row), label: name, value: values[row]!, marks: drawing.keyMarks[row]! })),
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

/** Grouped columns on a zero baseline. `width` is the measured plot width; omit it on the server. */
export function barChartView(options: BarChartOptions, id: string, width?: number): ChartView {
  return cartesianView('bar', options, id, width)
}

// ── Donut ──────────────────────────────────────────────────

const TURN = Math.PI * 2

function ringPath(center: number, outer: number, inner: number, start: number, end: number): string {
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
  const textures = new Textures(safeId(id))

  const styles = identities((options.items ?? []).map(({ color }) => color))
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
