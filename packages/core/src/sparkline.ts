import { clamp, isValue, numberFormats, resolveLabels, round, singleColor } from './chart.js'
import type { ChartColor, ChartMark, ChartOptions, ChartTable, ChartValue } from './chart.js'

export interface SparklineOptions extends Pick<ChartOptions, 'locale' | 'formatValue' | 'labels' | 'i18n'> {
  /** Accessible name. It is not visible, so show it in the table header or card around the sparkline. */
  label: string
  /** Values in order. `null`, `undefined`, and non-finite numbers are gaps. */
  values: readonly ChartValue[]
  /** Names of the values in the data table; positions are numbered without them. */
  categories?: readonly string[]
  /** `line` (default) fits its scale to the data; `bar` always includes zero. */
  variant?: 'line' | 'bar'
  color?: ChartColor
  /** Bounds of the scale. Give every row of a table the same ones to make rows comparable. */
  min?: number
  max?: number
  /** Add the data table disclosure below the drawing, for example in a card. */
  dataTable?: boolean
}

/** Complete description of a rendered sparkline. It is stretched by CSS, so it needs no measured width. */
export interface SparklineView {
  /** Accessible name of the drawing, with a summary of the values. */
  imageLabel: string
  viewBox: string
  marks: ChartMark[]
  empty?: string
  tableLabel: string
  table?: ChartTable
}

const WIDTH = 100
const HEIGHT = 24
/** Room for the stroke and the dots, whose size does not follow the drawing. */
const INSET = 3
const STUB = 1.5

/** A word-sized line or bar chart. */
export function sparklineView(options: SparklineOptions): SparklineView {
  const labels = resolveLabels(options)
  const format = numberFormats(options).value
  const color = singleColor(options.color)
  const bars = options.variant === 'bar'
  const values = (options.values ?? []).map(value => (isValue(value) ? value : undefined))
  const known = values.filter(isValue)

  let min = Infinity
  let max = -Infinity
  for (const value of known) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  const bounds = [options.min, options.max, bars ? 0 : undefined].filter(isValue)
  const low = Math.min(min, ...bounds)
  const high = Math.max(max, ...bounds)
  const top = bars ? 0 : INSET
  const bottom = HEIGHT - top
  // Halving first keeps an extreme span finite. One distinct value runs through the middle.
  const span = high / 2 - low / 2
  const y = (value: number) => (span > 0 ? bottom - ((value / 2 - low / 2) / span) * (bottom - top) : bars ? bottom : HEIGHT / 2)

  const marks: ChartMark[] = []
  const add = (kind: ChartMark['kind'], d: string) => { if (d) marks.push({ key: kind, kind, color, d }) }
  if (known.length && bars) {
    const step = WIDTH / values.length
    const width = step * 0.75
    const baseline = y(0)
    const bar = (index: number, from: number, to: number) => {
      const x = round(step * index + (step - width) / 2)
      return `M${x} ${round(from)}H${round(x + width)}V${round(to)}H${x}Z`
    }
    // Zero is a flat neutral stub and a tiny value a colored one, while a missing value leaves its place empty.
    const stub = clamp(baseline - STUB, 0, HEIGHT - STUB)
    add('zero', values.map((value, index) => (value === 0 ? bar(index, stub, stub + STUB) : '')).join(''))
    add('bar', values.map((value, index) => {
      if (!value) return ''
      const end = value > 0 ? Math.min(y(value), baseline - STUB) : Math.max(y(value), baseline + STUB)
      return bar(index, baseline, end)
    }).join(''))
  } else if (known.length) {
    const x = (index: number) => (values.length > 1 ? INSET + (index / (values.length - 1)) * (WIDTH - 2 * INSET) : WIDTH / 2)
    const last = values.lastIndexOf(known.at(-1))
    let line = ''
    let dots = ''
    values.forEach((value, index) => {
      if (value === undefined) return
      const position = `${round(x(index))} ${round(y(value))}`
      const start = values[index - 1] === undefined
      const alone = start && values[index + 1] === undefined
      if (!alone) line += `${start ? 'M' : 'L'}${position}`
      // A line without length and with round caps stays a circle at any stretch.
      if (alone || index === last) dots += `M${position}h0`
    })
    add('line', line)
    add('dot', dots)
  }

  const cell = (value: number | undefined) => (value === undefined ? labels.missing : format(value))
  return {
    imageLabel: `${options.label}. ${known.length ? labels.summary({
      type: 'sparkline', series: 1, points: values.length, missing: values.length - known.length,
      min: format(min), max: format(max), first: format(known[0]!), last: format(known.at(-1)!),
    }) : labels.empty}`,
    viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
    marks,
    // The whole sentence of an empty chart does not fit in a table cell.
    empty: known.length ? undefined : labels.missing,
    tableLabel: labels.dataTable,
    table: options.dataTable && values.length ? {
      caption: options.label,
      columns: [labels.category, labels.value],
      rows: values.map((value, index) => ({ key: String(index), header: options.categories?.[index] ?? String(index + 1), cells: [cell(value)] })),
    } : undefined,
  }
}
