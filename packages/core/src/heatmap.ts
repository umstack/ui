import { getDayOfWeek } from '@internationalized/date'
import type { DateValue, DayOfWeek } from '@internationalized/date'
import { categoryAxis, chartTicks, clamp, dimension, emptyPoint, frame, isValue, numberFormats, resolveLabels, round, singleColor, textWidth, truncate } from './chart.js'
import type { ChartColor, ChartLabels, ChartMark, ChartOptions, ChartSummary, ChartTable, ChartText, ChartValue, ChartView } from './chart.js'

interface HeatmapBaseOptions extends ChartOptions {
  /** Palette slot that the steps are mixed from, 1 by default. */
  color?: ChartColor
  /** Bounds of the color scale. Give several heatmaps the same ones to make them comparable. */
  min?: number
  max?: number
  /** Height of a row in pixels. The width follows the container. */
  rowHeight?: number
}

export interface HeatmapOptions extends HeatmapBaseOptions {
  rows: readonly string[]
  columns: readonly string[]
  /** One list per row with one value per column. `null`, `undefined`, and non-finite numbers are missing. */
  values: readonly (readonly ChartValue[])[]
}

export interface CalendarHeatmapItem {
  /** Day as `YYYY-MM-DD`. */
  date: string
  value: ChartValue
}

export interface CalendarHeatmapOptions extends HeatmapBaseOptions {
  /** Days in any order. A day that is absent has no data, and the last entry of a repeated day counts. */
  items: readonly CalendarHeatmapItem[]
  /** Calendar year to show. Defaults to the year of the earliest item. */
  year?: number
  /** First and last day as `YYYY-MM-DD`, for example of an academic year. They override `year`; two years at most. */
  start?: string
  end?: string
  /** First row. Defaults to the locale's first day of the week. */
  firstDayOfWeek?: DayOfWeek
}

// ── Color scale ────────────────────────────────────────────

interface Step { kind: 'zero' | 'cell'; level?: number; label: string; upper: number }

/**
 * Round steps in which each upper bound is included. Without negative values zero is a step of its own,
 * so that "nothing" differs from "little" as well as from a missing value.
 */
function colorSteps(values: number[], options: HeatmapBaseOptions, labels: ChartLabels): Step[] {
  let low = Infinity
  let high = -Infinity
  for (const value of values) {
    low = Math.min(low, value)
    high = Math.max(high, value)
  }
  if (low > high) return []
  if (isValue(options.min)) low = Math.min(low, options.min)
  if (isValue(options.max)) high = Math.max(high, options.max)

  const formats = numberFormats(options)
  const zero: Step[] = low === 0 ? [{ kind: 'zero', label: formats.value(0), upper: 0 }] : []
  if (high === 0 && low === 0) return zero
  const ticks = low === high ? { values: [low, high], step: 0 } : chartTicks(low, high, 5)
  const whole = values.every(Number.isSafeInteger)
  const format = whole || low === high ? formats.value : formats.tick(ticks)
  const ranges = ticks.values.slice(1).flatMap((upper, index) => {
    const lower = ticks.values[index]!
    if (!whole) return [{ from: lower, to: upper, upper }]
    // Whole numbers need no shared bounds: 1–10, 11–20. Steps below one hold no whole number at times.
    const from = index === 0 && !(low >= 0 && lower === 0) ? Math.ceil(lower) : Math.floor(lower) + 1
    return from <= Math.floor(upper) ? [{ from, to: Math.floor(upper), upper }] : []
  })
  return [...zero, ...ranges.map(({ from, to, upper }, index): Step => ({
    kind: 'cell',
    level: ranges.length > 1 ? Math.round(1 + (index * 5) / (ranges.length - 1)) : 6,
    label: from === to ? format(from) : labels.range(format(from), format(to)),
    upper,
  }))]
}

// ── Drawing ────────────────────────────────────────────────

interface Box { x: number; y: number; width: number; height: number }

const outline = ({ x, y, width, height }: Box, inset = 0) =>
  `M${round(x + inset)} ${round(y + inset)}H${round(x + width - inset)}V${round(y + height - inset)}H${round(x + inset)}Z`
/** A crossed-out empty box differs from every filled step without its color. */
const crossed = (box: Box) =>
  `${outline(box, 0.5)}M${round(box.x + 0.5)} ${round(box.y + box.height - 0.5)}L${round(box.x + box.width - 0.5)} ${round(box.y + 0.5)}`
const keyBox: Box = { x: 2, y: 2, width: 12, height: 12 }

interface Layout {
  type: 'heatmap' | 'calendar'
  labels: ChartLabels
  width: number
  height: number
  left: number
  top: number
  columnWidth: number
  rowHeight: number
  cells: { title: string; value: number | undefined }[]
  /** Column and row of a cell. */
  position: (index: number) => [column: number, row: number]
  /** Cell at a column and row. */
  indexOf: (column: number, row: number) => number | undefined
  axis: ChartText[]
  table?: ChartTable
  summary: Pick<ChartSummary, 'series' | 'points' | 'first' | 'last'>
  move: NonNullable<ChartView['move']>
}

function gridView(options: HeatmapBaseOptions, id: string, layout: Layout): ChartView {
  const { type, labels, width, height, left, top, columnWidth, rowHeight, cells, position, indexOf } = layout
  const format = numberFormats(options).value
  const color = singleColor(options.color)
  const values = cells.map(({ value }) => value).filter(isValue)
  const steps = colorSteps(values, options, labels)
  const missing = cells.length - values.length
  const hasValues = values.length > 0
  const gap = Math.min(columnWidth, rowHeight) >= 8 ? 2 : columnWidth >= 4 ? 1 : 0
  const box = (index: number): Box => {
    const [column, row] = position(index)
    return { x: left + column * columnWidth + gap / 2, y: top + row * rowHeight + gap / 2, width: columnWidth - gap, height: rowHeight - gap }
  }
  const stepOf = (value: number) => {
    const found = steps.findIndex(({ upper }) => value <= upper)
    return found < 0 ? steps.length - 1 : found
  }

  // One path per step keeps a year of days to a few elements.
  const paths = steps.map(() => '')
  let gaps = ''
  if (hasValues) {
    cells.forEach(({ value }, index) => {
      if (value === undefined) gaps += crossed(box(index))
      else paths[stepOf(value)] += outline(box(index))
    })
  }
  const stepMark = (step: number, d: string): ChartMark => ({ key: `step-${step}`, kind: steps[step]!.kind, color, d, level: steps[step]!.level })
  const gapMark = (d: string): ChartMark => ({ key: 'missing', kind: 'missing', color, d })
  const symbol = (value: number | undefined) =>
    [value === undefined ? gapMark(crossed(keyBox)) : stepMark(stepOf(value), outline(keyBox))]
  let min = Infinity
  let max = -Infinity
  for (const value of values) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }

  return {
    ...frame(options, id, labels, { type, ...layout.summary, missing, ...(hasValues && { min: format(min), max: format(max) }) }),
    width,
    height,
    patterns: [],
    grid: [],
    axis: hasValues ? layout.axis : [],
    marks: [...paths.flatMap((d, step) => (d ? [stepMark(step, d)] : [])), ...(gaps ? [gapMark(gaps)] : [])],
    legend: hasValues ? [
      ...steps.map(({ label }, step) => ({ key: String(step), label, marks: [stepMark(step, outline(keyBox))] })),
      ...(missing ? [{ key: 'missing', label: labels.missing, marks: symbol(undefined) }] : []),
    ] : [],
    empty: hasValues ? undefined : labels.empty,
    tableLabel: labels.dataTable,
    table: layout.table,
    count: hasValues ? cells.length : 0,
    lastIndex: hasValues ? cells.length - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyPoint(labels.empty)
      const index = clamp(requested, 0, cells.length - 1)
      const { title, value } = cells[index]!
      const text = value === undefined ? labels.missing : format(value)
      const cell = box(index)
      const right = cell.x + cell.width
      // Beside the cell on the roomier side; a cell across the middle has its readout start there.
      const side = cell.x + cell.width / 2 > width / 2 ? 'start' : 'end'
      const x = side === 'start' ? Math.max(cell.x, width / 2) : Math.min(right, width / 2)
      return {
        title,
        valueText: `${title}: ${text}`,
        rows: [{ key: 'value', label: '', value: text, marks: symbol(value) }],
        highlight: '',
        marks: [{ key: 'outline', kind: 'outline', color, d: outline(cell) }],
        left: `${round((x / width) * 100)}%`,
        top: `${round((cell.y / height) * 100)}%`,
        side,
      }
    },
    indexAt: (x, y) => (hasValues ? indexOf(Math.floor((x - left) / columnWidth), Math.floor((y - top) / rowHeight)) : undefined),
    move: (index, key, toEdge) => (hasValues ? layout.move(index, key, toEdge) : undefined),
  }
}

const TOP = 22
const EDGE = 4
const labelGutter = (names: string[], width: number) => {
  const shown = names.map(name => truncate(name, width * 0.35))
  return { shown, left: round(Math.max(0, ...shown.map(textWidth)) + 10) }
}
const rowAxis = (shown: string[], left: number, rowHeight: number, every = 1): ChartText[] => shown.flatMap((text, row) => (
  row % every ? [] : [{ key: `row-${row}`, x: left - 6, y: round(TOP + (row + 0.5) * rowHeight + 4), text, anchor: 'end' as const }]))

// ── Rows by columns ────────────────────────────────────────

/** Rows by columns, such as weekdays by hours. `width` is the measured plot width; omit it on the server. */
export function heatmapView(options: HeatmapOptions, id: string, measuredWidth?: number): ChartView {
  const labels = resolveLabels(options)
  const width = dimension(measuredWidth, 640, 120)
  const rowHeight = dimension(options.rowHeight, 28, 12)
  const values = options.values ?? []
  const name = (names: readonly string[] | undefined, count: number) =>
    Array.from({ length: Math.max(names?.length ?? 0, count) }, (_, index) => names?.[index] ?? String(index + 1))
  const rows = name(options.rows, values.length)
  const columns = name(options.columns, values.reduce((most, row) => Math.max(most, row?.length ?? 0), 0))
  const count = columns.length
  const { shown, left } = labelGutter(rows, width)
  const right = width - EDGE
  const columnWidth = (right - left) / Math.max(1, count)
  const cells = rows.flatMap((row, y) => columns.map((column, x) => {
    const value = values[y]?.[x]
    return { title: `${row}, ${column}`, value: isValue(value) ? value : undefined }
  }))
  const last = cells.length - 1
  const format = numberFormats(options).value

  return gridView(options, id, {
    type: 'heatmap',
    labels,
    width,
    height: TOP + Math.max(1, rows.length) * rowHeight + EDGE,
    left,
    top: TOP,
    columnWidth,
    rowHeight,
    cells,
    position: index => [index % count, Math.floor(index / count)],
    indexOf: (column, row) => (column >= 0 && column < count && row >= 0 && row < rows.length ? row * count + column : undefined),
    axis: [
      ...rowAxis(shown, left, rowHeight),
      ...categoryAxis(columns, { left, right, step: columnWidth, x: index => left + columnWidth * (index + 0.5) }, TOP - 8),
    ],
    table: cells.length ? {
      caption: options.label,
      columns: [labels.category, ...columns],
      rows: rows.map((header, row) => ({
        key: String(row),
        header,
        cells: cells.slice(row * count, (row + 1) * count).map(({ value }) => (value === undefined ? labels.missing : format(value))),
      })),
    } : undefined,
    summary: { series: rows.length, points: count },
    move: (index, key, toEdge) => {
      const column = index % count
      const start = index - column
      // rtl: the plot is always left to right, so arrows move the way they point.
      switch (key) {
        case 'ArrowLeft': return Math.max(start, index - 1)
        case 'ArrowRight': return Math.min(start + count - 1, index + 1)
        case 'ArrowUp': return index >= count ? index - count : index
        case 'ArrowDown': return index + count <= last ? index + count : index
        case 'Home': return toEdge ? 0 : start
        case 'End': return toEdge ? last : start + count - 1
        case 'PageUp': return column
        case 'PageDown': return last - (count - 1) + column
        default: return undefined
      }
    },
  })
}

// ── Calendar ───────────────────────────────────────────────

const DAY = 86_400_000
/** Two years, one of them a leap year. */
const MAX_DAYS = 731

/**
 * 5 January 1970, whose row tells how a locale's week starts. The lookup reads only the Julian day; a real
 * `CalendarDate` would add 3 kB of calendar arithmetic to every chart.
 */
const MONDAY = { calendar: { toJulianDay: () => 2_440_592 } } as unknown as DateValue

/** Days since 1970 of a real `YYYY-MM-DD` date. Counting in UTC has no daylight-saving gaps. */
function dayNumber(date: string | undefined): number | undefined {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined
  const time = Date.parse(`${date}T00:00:00Z`)
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== date ? undefined : time / DAY
}
const utc = (day: number) => new Date(day * DAY)

function shiftMonth(day: number, months: number): number {
  const date = utc(day)
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1))
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  return first.getTime() / DAY + Math.min(date.getUTCDate(), length) - 1
}

/** Days as weekday rows by week columns. `width` is the measured plot width; omit it on the server. */
export function calendarHeatmapView(options: CalendarHeatmapOptions, id: string, measuredWidth?: number): ChartView {
  const labels = resolveLabels(options)
  const locale = options.locale || options.i18n?.locale || 'en-US'
  const width = dimension(measuredWidth, 640, 120)
  const rowHeight = dimension(options.rowHeight, 14, 8)
  const format = numberFormats(options).value
  // The grid follows Gregorian months, so the names do too.
  const dates = (parts: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { ...parts, calendar: 'gregory', timeZone: 'UTC' })
    return (day: number) => formatter.format(utc(day))
  }

  const known = new Map<number, number | undefined>()
  let earliest = Infinity
  for (const { date, value } of options.items ?? []) {
    const day = dayNumber(date)
    if (day === undefined) continue
    known.set(day, isValue(value) ? value : undefined)
    earliest = Math.min(earliest, day)
  }
  const year = options.year ?? (earliest < Infinity ? utc(earliest).getUTCFullYear() : undefined)
  const start = dayNumber(options.start) ?? dayNumber(`${year}-01-01`) ?? NaN
  const end = dayNumber(options.end) ?? dayNumber(`${year}-12-31`) ?? NaN
  const count = end >= start ? Math.min(end - start + 1, MAX_DAYS) : 0

  const mondayRow = getDayOfWeek(MONDAY, locale, options.firstDayOfWeek)
  const rowOf = (day: number) => (((day - 4 + mondayRow) % 7) + 7) % 7
  const offset = count ? rowOf(start) : 0
  const columns = Math.max(1, Math.ceil((count + offset) / 7))
  const weekday = dates({ weekday: 'short' })
  const { shown, left } = labelGutter(Array.from({ length: 7 }, (_, row) => weekday(4 - mondayRow + row)), width)
  const columnWidth = (width - EDGE - left) / columns

  const fullDate = dates({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const cells = Array.from({ length: count }, (_, index) => ({ title: fullDate(start + index), value: known.get(start + index) }))
  const last = count - 1
  const longDate = dates({ year: 'numeric', month: 'long', day: 'numeric' })

  return gridView(options, id, {
    type: 'calendar',
    labels,
    width,
    height: TOP + 7 * rowHeight + EDGE,
    left,
    top: TOP,
    columnWidth,
    rowHeight,
    cells,
    position: index => [Math.floor((index + offset) / 7), (index + offset) % 7],
    indexOf: (column, row) => {
      const index = column * 7 + row - offset
      return row >= 0 && row < 7 && index >= 0 && index < count ? index : undefined
    },
    axis: [
      ...rowAxis(shown, left, rowHeight, rowHeight < 18 ? 2 : 1),
      ...monthAxis(start, count, dates({ month: 'short' }), index => left + Math.floor((index + offset) / 7) * columnWidth, width),
    ],
    table: count ? {
      caption: options.label,
      columns: [labels.date, labels.value],
      rows: cells.map(({ title, value }, index) => ({
        key: String(start + index), header: title, cells: [value === undefined ? labels.missing : format(value)],
      })),
    } : undefined,
    summary: { series: 1, points: count, ...(count && { first: longDate(start), last: longDate(start + last) }) },
    move: (index, key, toEdge) => {
      const row = (index + offset) % 7
      // rtl: the plot is always left to right, so arrows move the way they point.
      switch (key) {
        case 'ArrowLeft': return index >= 7 ? index - 7 : index
        case 'ArrowRight': return index + 7 <= last ? index + 7 : index
        case 'ArrowUp': return Math.max(0, index - 1)
        case 'ArrowDown': return Math.min(last, index + 1)
        case 'Home': return toEdge ? 0 : Math.max(0, index - row)
        case 'End': return toEdge ? last : Math.min(last, index - row + 6)
        case 'PageUp': return clamp(shiftMonth(start + index, -1) - start, 0, last)
        case 'PageDown': return clamp(shiftMonth(start + index, 1) - start, 0, last)
        default: return undefined
      }
    },
  })
}

/** Names at the first week of each month. A name without room is left out, a cut-off first month before a whole one. */
function monthAxis(start: number, count: number, name: (day: number) => string, x: (index: number) => number, width: number): ChartText[] {
  const result: (ChartText & { end: number })[] = []
  for (let index = 0; index < count;) {
    const text = name(start + index)
    const left = round(x(index))
    const month: typeof result[number] = { key: `month-${index}`, x: left, y: TOP - 8, text, anchor: 'start', end: left + textWidth(text) }
    if (result.length === 1 && index < 15 && result[0]!.end + 4 > left) result.pop()
    if ((result.at(-1)?.end ?? -Infinity) + 4 <= left && month.end <= width) result.push(month)
    index = shiftMonth(start + index - utc(start + index).getUTCDate() + 1, 1) - start
  }
  return result.map(({ end: _, ...text }) => text)
}
