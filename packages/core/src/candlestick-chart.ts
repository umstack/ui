import { categoryAxis, clamp, compareValue, createValueScale, dimension, isValue, numberFormats, round, singleColor, textWidth } from './chart.js'
import type { ChartColor, ChartValue } from './chart.js'
import { emptyShapePoint, ownShapeLabels, rectPath, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeCommonLabels, ChartShapeMark, ChartShapeView, ZoomableChartOptions } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed, zoomVisibleItems } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'
import { labelTable } from './i18n/labels.js'

export interface CandlestickItem {
  /** Name of the period, such as a day. */
  label: string
  open: ChartValue
  high: ChartValue
  low: ChartValue
  close: ChartValue
}

export interface CandlestickChartSummary {
  type: 'candlestick'
  periods: number
  /** Periods without all four values. */
  missing: number
  /** Formatted lowest and highest value; absent without values. */
  min?: string
  max?: string
}

export interface CandlestickChartOwnLabels {
  period: string
  open: string
  high: string
  low: string
  close: string
  change: string
  rising: string
  falling: string
  unchanged: string
  summary: (summary: CandlestickChartSummary) => string
}

/** Every string of a candlestick chart. */
export type CandlestickChartLabels = ChartShapeCommonLabels & CandlestickChartOwnLabels

export interface CandlestickChartOptions extends Omit<ZoomableChartOptions, 'labels'> {
  /** Periods in order. One without all four values leaves a gap. */
  items: readonly CandlestickItem[]
  /** Color of a period that closes higher. Its body is hollow. Defaults to 3. */
  risingColor?: ChartColor
  /** Color of a period that closes lower. Its body is solid. Defaults to 8. */
  fallingColor?: ChartColor
  /** Widen the value axis down to this value. */
  min?: number
  /** Widen the value axis up to this value. */
  max?: number
  /** Height in pixels, 320 by default. */
  height?: number
  labels?: Partial<CandlestickChartLabels>
}

const candlestickLabels = /* @__PURE__ */ labelTable<CandlestickChartOwnLabels>(i18n => {
  const periods = (count: number) => i18n.t('candlestickChart.periods', { one: '{count} period', other: '{count} periods' }, { count })
  return {
    period: i18n.t('candlestickChart.period', 'Period'),
    open: i18n.t('candlestickChart.open', 'Open'),
    high: i18n.t('candlestickChart.high', 'High'),
    low: i18n.t('candlestickChart.low', 'Low'),
    close: i18n.t('candlestickChart.close', 'Close'),
    change: i18n.t('chart.change', 'Change'),
    rising: i18n.t('candlestickChart.rising', 'Rising'),
    falling: i18n.t('candlestickChart.falling', 'Falling'),
    unchanged: i18n.t('candlestickChart.unchanged', 'Unchanged'),
    summary: ({ periods: count, missing, min, max }) => i18n.t('candlestickChart.summary', 'Candlestick chart with {periods}{values}{gaps}', {
      periods: periods(count),
      values: min === undefined || max === undefined ? '' : i18n.t('chart.valuesRange', ', values from {min} to {max}', { min, max }),
      gaps: missing ? i18n.t('chart.withoutData', ', {count} without data', { count: periods(missing) }) : '',
    }),
  }
})

type Direction = 'rise' | 'fall' | 'same'

/** Opening, highest, lowest, and closing value of each period, with zoom along the periods. */
export function candlestickChartView(
  options: CandlestickChartOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const labels = ownShapeLabels(options, candlestickLabels)
  const formats = numberFormats({ ...options, locale: shapeLocale(options) })
  const width = dimension(measuredWidth, 640, 140)
  const height = dimension(options.height, 320, 140)
  const colors = { rise: singleColor(options.risingColor ?? 3), fall: singleColor(options.fallingColor ?? 8), same: 'other' }

  let min = Infinity
  let max = -Infinity
  const periods = (options.items ?? []).map(({ label, open, high, low, close }) => {
    if (!isValue(open) || !isValue(high) || !isValue(low) || !isValue(close)) return { label }
    // Feeds sometimes report an opening outside the range. The line covers all four values, and the texts stay as given.
    const bottom = Math.min(open, high, low, close)
    const top = Math.max(open, high, low, close)
    min = Math.min(min, bottom)
    max = Math.max(max, top)
    const direction: Direction = close > open ? 'rise' : close < open ? 'fall' : 'same'
    return { label, values: { open, high, low, close, bottom, top, direction } }
  })
  const count = periods.length
  const hasValues = min <= max
  const missing = periods.reduce((sum, { values }) => sum + (values ? 0 : 1), 0)

  const top = 14
  const bottom = height - 28
  const scale = createValueScale({
    min, max, hasValues, top, bottom, maxLabelWidth: width * 0.3, zeroBaseline: false, formats,
    explicitMin: options.min, explicitMax: options.max,
  })
  const left = hasValues ? round(Math.max(36, ...scale.labels.map(textWidth)) + 14) : 12
  const right = width - 12
  const [start, end] = options.zoomable && isZoomed(zoom) ? zoomVisibleItems(count, zoom.x, zoom.scaleX) : [0, count]
  const step = (right - left) / Math.max(1, end - start)
  const center = (index: number) => left + (index - start + 0.5) * step
  const body = clamp(step * 0.7, 1, 28)

  // One path for all periods of a kind keeps years of days light.
  const wicks: Record<Direction, string> = { rise: '', fall: '', same: '' }
  const bodies = { rise: '', fall: '' }
  const shown = new Set<Direction>()
  periods.forEach(({ values }, index) => {
    if (!values) return
    const { direction } = values
    shown.add(direction)
    if (index < start || index >= end) return
    const x = round(center(index))
    const from = scale.y(Math.max(values.open, values.close))
    const to = scale.y(Math.min(values.open, values.close))
    const half = body / 2
    if (direction === 'same') {
      wicks.same += `M${x} ${round(scale.y(values.top))}V${round(scale.y(values.bottom))}M${round(x - half)} ${round(from)}H${round(x + half)}`
      return
    }
    // The line stops at the body, which is hollow for a rising period.
    wicks[direction] += `M${x} ${round(scale.y(values.top))}V${round(from)}M${x} ${round(to)}V${round(scale.y(values.bottom))}`
    bodies[direction] += rectPath(x - half, from, body, Math.max(1, to - from))
  })
  // A hollow body needs room for two edges. Narrower ones are solid, and zoom brings the difference back.
  const risingKind = body >= 4 ? 'rise' : 'fall'
  const marks: ChartShapeMark[] = [
    ...(['rise', 'fall', 'same'] as const).flatMap((direction): ChartShapeMark[] => (wicks[direction]
      ? [{ key: `wick-${direction}`, kind: 'wick', color: colors[direction], d: wicks[direction] }]
      : [])),
    ...(bodies.rise ? [{ key: 'rise', kind: risingKind, color: colors.rise, d: bodies.rise } satisfies ChartShapeMark] : []),
    ...(bodies.fall ? [{ key: 'fall', kind: 'fall', color: colors.fall, d: bodies.fall } satisfies ChartShapeMark] : []),
  ]

  const keyMarks = (direction: Direction): ChartShapeMark[] => (direction === 'same'
    ? [{ key: 'wick', kind: 'wick', color: colors.same, d: 'M8 2V14M3 8H13' }]
    : [
        { key: 'wick', kind: 'wick', color: colors[direction], d: 'M8 1V4M8 12V15' },
        { key: 'body', kind: direction, color: colors[direction], d: rectPath(4, 4, 8, 8) },
      ])
  const names = { rise: labels.rising, fall: labels.falling, same: labels.unchanged }

  const textsOf = ({ open, high, low, close }: { open: number; high: number; low: number; close: number }) => {
    const change = compareValue(close, open, formats)
    return [
      { key: 'open', label: labels.open, value: formats.value(open) },
      { key: 'high', label: labels.high, value: formats.value(high) },
      { key: 'low', label: labels.low, value: formats.value(low) },
      { key: 'close', label: labels.close, value: formats.value(close) },
      { key: 'change', label: labels.change, value: change ? change.text : '–' },
    ]
  }
  const columns = [labels.period, labels.open, labels.high, labels.low, labels.close]

  return {
    ...shapeFrame(options, id, labels, {
      type: 'candlestick', periods: count, missing,
      ...(hasValues && { min: formats.value(min), max: formats.value(max) }),
    }, 'x'),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: [],
    grid: hasValues ? scale.ticks.values.map((value, index) => ({
      key: String(index), d: `M${left} ${round(scale.y(value))}H${right}`, baseline: value === 0,
    })) : [],
    axis: hasValues ? [
      ...scale.ticks.values.map((value, index) => ({
        key: `y-${index}`, x: left - 8, y: round(scale.y(value) + 4), text: scale.labels[index] ?? '', anchor: 'end' as const,
      })),
      ...categoryAxis(periods.slice(start, end).map(({ label }) => label), { left, right, step, x: index => center(index + start) }, bottom + 18)
        .map(({ key, x, y, text, anchor }) => ({ key: `x-${key}`, x, y, text, anchor })),
    ] : [],
    marks,
    shapeLabels: [],
    legend: (['rise', 'fall', 'same'] as const).filter(direction => shown.has(direction))
      .map(direction => ({ key: direction, label: names[direction], marks: keyMarks(direction) })),
    empty: hasValues ? undefined : labels.empty,
    table: count > 0 ? {
      caption: options.label,
      columns: [...columns, labels.change],
      rows: periods.map(({ label, values }, index) => ({
        key: String(index),
        header: label,
        cells: values ? textsOf(values).map(({ value }) => value) : Array.from({ length: 5 }, () => labels.missing),
      })),
    } : undefined,
    csv: count > 0 ? {
      columns,
      rows: periods.map(({ label, values }) => (values
        ? [label, values.open, values.high, values.low, values.close]
        : [label, null, null, null, null])),
    } : undefined,
    zoomArea: { left, top, right, bottom },
    position: index => ({ x: (clamp(index, 0, count - 1) + 0.5) / Math.max(1, count), y: 0.5 }),
    isShown: index => index >= start && index < end,
    count: hasValues ? count : 0,
    lastIndex: hasValues ? count - 1 : 0,
    point: requested => {
      const index = clamp(requested, 0, count - 1)
      const period = periods[index]
      if (!hasValues || !period) return emptyShapePoint(labels.empty)
      const { label, values } = period
      const x = center(index)
      const place = {
        title: label,
        highlight: rectPath(x - step / 2, top, step, bottom - top),
        left: `${round((clamp(x, left, right) / width) * 100)}%`,
        top: `${round((top / height) * 100)}%`,
        side: x > width / 2 ? 'start' as const : 'end' as const,
        marks: [],
      }
      if (!values) return { ...place, valueText: `${label}: ${labels.missing}`, rows: [{ key: 'missing', label: '', value: labels.missing, marks: [] }] }
      const texts = textsOf(values)
      return {
        ...place,
        valueText: `${label}: ${names[values.direction]}, ${texts.map(text => `${text.label} ${text.value}`).join(', ')}`,
        rows: texts.map(text => ({ ...text, marks: text.key === 'change' ? keyMarks(values.direction) : [] })),
      }
    },
    indexAt: (x, y) => (!hasValues || x < left || x > right || y < 0 || y > height
      ? undefined
      : clamp(start + Math.floor((x - left) / step), start, end - 1)),
  }
}
