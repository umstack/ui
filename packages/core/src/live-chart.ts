import { categoryAxis, chartTicks, clamp, dimension, isValue, numberFormats, round, textWidth, truncate } from './chart.js'
import type { ChartSeries, ChartValue } from './chart.js'
import {
  emptyShapePoint,
  resolveShapeLabels,
  shapeFrame,
  shapeIdentities,
  shapeMarkerPath,
} from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeOptions, ChartShapeText, ChartShapeView } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed, zoomVisibleDomain } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'

export interface LiveDomainOptions {
  /** Fixed lower Y bound. Widens only if incoming data falls below it. */
  min?: number
  /** Fixed upper Y bound. Widens only if incoming data rises above it. */
  max?: number
  /** Headroom ratio added when expanding the domain (defaults to `0.15`, i.e. 15%). */
  padding?: number
  /** Always include zero in the Y domain. Defaults to `false`. */
  zeroBaseline?: boolean
  /**
   * Fraction of excess headroom reclaimed per update when data stays under 50% of the span.
   * Set to `0` to lock high-water marks completely. Defaults to `0.08`.
   */
  shrinkRate?: number
  /** Prior `[low, high]` domain to stabilize against. */
  previousDomain?: readonly [number, number]
}

/**
 * Compute a jump-free Y domain for streaming data:
 * - Expands immediately with headroom when new values exceed the current window.
 * - Holds the domain completely steady while values stay in the comfortable middle band.
 * - Gently eases excess headroom when values drop far below the prior peak.
 */
export function stabilizeLiveDomain(
  values: readonly ChartValue[],
  options: LiveDomainOptions = {},
): [number, number] {
  const valid = values.filter(isValue)
  const zero = options.zeroBaseline === true
  const padding = clamp(isValue(options.padding) ? options.padding : 0.15, 0, 1)
  const shrinkRate = clamp(isValue(options.shrinkRate) ? options.shrinkRate : 0.08, 0, 0.5)

  let dataMin = valid.length ? Math.min(...valid) : 0
  let dataMax = valid.length ? Math.max(...valid) : 1
  if (zero) {
    dataMin = Math.min(0, dataMin)
    dataMax = Math.max(0, dataMax)
  }

  const fixedMin = isValue(options.min) ? options.min : undefined
  const fixedMax = isValue(options.max) ? options.max : undefined

  const rawSpan = dataMax - dataMin
  const padAmount = rawSpan > 0 ? rawSpan * padding : Math.max(1, Math.abs(dataMax) * padding)
  const paddedMin = fixedMin !== undefined ? Math.min(fixedMin, dataMin) : (zero && dataMin >= 0 ? 0 : dataMin - padAmount)
  const paddedMax = fixedMax !== undefined ? Math.max(fixedMax, dataMax) : (zero && dataMax <= 0 ? 0 : dataMax + padAmount)

  const prev = options.previousDomain
  if (!prev || !Number.isFinite(prev[0]) || !Number.isFinite(prev[1]) || prev[1] <= prev[0]) {
    return [paddedMin, paddedMax > paddedMin ? paddedMax : paddedMin + 1]
  }

  let [low, high] = prev
  // Expand immediately with headroom if data breaks out of the previous domain.
  if (dataMin < low) low = paddedMin
  if (dataMax > high) high = paddedMax
  if (fixedMin !== undefined) low = Math.min(low, fixedMin)
  if (fixedMax !== undefined) high = Math.max(high, fixedMax)

  // Shrink gently only if values occupy less than half the current span and shrinkRate > 0.
  const currentSpan = high - low
  if (shrinkRate > 0 && currentSpan > 0 && rawSpan < currentSpan * 0.5 && dataMin >= low && dataMax <= high) {
    const nextLow = fixedMin !== undefined ? Math.min(fixedMin, dataMin) : low + (paddedMin - low) * shrinkRate
    const nextHigh = fixedMax !== undefined ? Math.max(fixedMax, dataMax) : high + (paddedMax - high) * shrinkRate
    if (nextLow <= dataMin) low = nextLow
    if (nextHigh >= dataMax) high = nextHigh
  }

  return [low, high > low ? high : low + 1]
}

export interface LiveBufferSnapshot {
  categories: string[]
  series: ChartSeries[]
  paused: boolean
  pendingCount: number
}

/** Fixed-window rolling buffer with pause/resume queuing so inspecting live data never jumps. */
export class LiveChartBuffer {
  private readonly names: string[]
  private readonly colors: (ChartSeries['color'])[]
  private readonly windowSize: number
  private readonly maxPending: number
  private categories: string[] = []
  private columns: ChartValue[][] = []
  private pending: { category: string; values: readonly ChartValue[] }[] = []
  private pausedState = false

  constructor(
    series: readonly Pick<ChartSeries, 'name' | 'color'>[],
    options: { windowSize?: number; maxPending?: number } = {},
  ) {
    this.names = series.map(s => s.name)
    this.colors = series.map(s => s.color)
    this.windowSize = clamp(Math.round(options.windowSize ?? 30), 2, 500)
    this.maxPending = clamp(Math.round(options.maxPending ?? 500), 10, 5000)
    this.columns = series.map(() => [])
  }

  push(category: string, values: readonly ChartValue[]) {
    if (this.pausedState) {
      if (this.pending.length >= this.maxPending) this.pending.shift()
      this.pending.push({ category, values: [...values] })
      return
    }
    this.appendSample(category, values)
  }

  pause() {
    this.pausedState = true
  }

  resume() {
    this.pausedState = false
    for (const item of this.pending.splice(0)) this.appendSample(item.category, item.values)
  }

  togglePause(): boolean {
    if (this.pausedState) this.resume()
    else this.pause()
    return this.pausedState
  }

  isPaused(): boolean {
    return this.pausedState
  }

  pendingCount(): number {
    return this.pending.length
  }

  reset() {
    this.categories = []
    this.columns = this.names.map(() => [])
    this.pending = []
  }

  snapshot(): LiveBufferSnapshot {
    return {
      categories: [...this.categories],
      series: this.names.map((name, index) => ({
        name,
        color: this.colors[index],
        values: [...this.columns[index]!],
      })),
      paused: this.pausedState,
      pendingCount: this.pending.length,
    }
  }

  private appendSample(category: string, values: readonly ChartValue[]) {
    this.categories.push(category)
    if (this.categories.length > this.windowSize) this.categories.shift()
    this.columns.forEach((list, index) => {
      list.push(values[index] ?? null)
      if (list.length > this.windowSize) list.shift()
    })
  }
}

export interface LiveChartOptions extends ChartShapeOptions {
  categories: readonly string[]
  series: readonly ChartSeries[]
  /** Fixed number of horizontal slots so incoming samples do not stretch the X axis. Defaults to `Math.max(categories.length, 20)`. */
  windowSize?: number
  /** Fixed or minimum Y-axis bound for jump-free scaling. */
  yMin?: number
  /** Fixed or maximum Y-axis bound for jump-free scaling. */
  yMax?: number
  /** Headroom ratio added on expansion (default `0.15`). */
  domainPadding?: number
  /** Shrink damping rate (default `0.08`; `0` locks high-water marks). */
  shrinkRate?: number
  /** Include zero on the Y axis. Defaults to `false`. */
  zeroBaseline?: boolean
  /** Controlled pause state for live updates. */
  paused?: boolean
  /** Number of buffered samples while paused (shown in status readout). */
  pendingCount?: number
  /** Minimum Y-axis label gutter in pixels so tick label widths never shift the plot. Defaults to `56`. */
  gutterWidth?: number
  /** Height in pixels, 280 by default. */
  height?: number
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export function liveChartView(
  options: LiveChartOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
  previousDomain?: readonly [number, number],
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const formats = numberFormats({ label: options.label, locale: options.locale, formatValue: options.formatValue })
  const width = dimension(measuredWidth, 640, 140)
  const height = dimension(options.height, 280, 140)
  const series = options.series ?? []
  const totalCount = Math.max(options.categories?.length ?? 0, ...series.map(s => s.values.length))
  const windowSlots = Math.max(totalCount, dimension(options.windowSize, Math.max(totalCount, 1), 2))
  const allNames = Array.from({ length: totalCount }, (_, index) => options.categories?.[index] ?? String(index + 1))
  const styles = shapeIdentities(series.map(s => s.color))

  // Slice visible window when zoomed along X.
  let startIndex = 0
  let endIndex = totalCount
  if (totalCount > 1 && options.zoomable && isZoomed(zoom)) {
    const [startRatio, endRatio] = zoomVisibleDomain(0, totalCount - 1, zoom.x, zoom.scaleX)
    startIndex = clamp(Math.floor(startRatio), 0, totalCount - 1)
    endIndex = clamp(Math.ceil(endRatio) + 1, startIndex + 2, totalCount)
  }

  const names = allNames.slice(startIndex, endIndex)
  const count = names.length
  const rows = series.map((s, index) => ({
    name: s.name,
    style: styles[index]!,
    values: names.map((_, offset) => {
      const value = s.values[startIndex + offset]
      return isValue(value) ? value : undefined
    }),
  }))

  const allFlatValues: ChartValue[] = []
  let dataMin = Infinity
  let dataMax = -Infinity
  for (const row of rows) {
    for (const v of row.values) {
      if (v === undefined) continue
      allFlatValues.push(v)
      dataMin = Math.min(dataMin, v)
      dataMax = Math.max(dataMax, v)
    }
  }
  const hasValues = dataMin <= dataMax
  const domain = hasValues
    ? stabilizeLiveDomain(allFlatValues, {
        min: options.yMin,
        max: options.yMax,
        padding: options.domainPadding,
        zeroBaseline: options.zeroBaseline,
        shrinkRate: options.shrinkRate,
        previousDomain,
      })
    : [0, 1] as [number, number]

  const top = 14
  const bottom = height - 28
  const ticks = chartTicks(domain[0], domain[1], clamp(Math.floor((bottom - top) / 48), 2, 7))
  const formatTick = formats.tick(ticks)
  const tickLabels = ticks.values.map(v => truncate(formatTick(v), width * 0.3))
  // Minimum fixed gutter prevents horizontal layout jumping as tick digit counts change.
  const minGutter = dimension(options.gutterWidth, 56, 36)
  const left = hasValues ? round(Math.max(minGutter, ...tickLabels.map(textWidth)) + 8) : 12
  const right = width - 14
  const low = ticks.values[0]!
  const high = ticks.values.at(-1)!
  const span = high - low || 1
  const y = (value: number) => bottom - ((value - low) / span) * (bottom - top)
  const slots = options.zoomable && isZoomed(zoom) ? Math.max(1, count - 1) : Math.max(1, windowSlots - 1)
  const step = (right - left) / slots
  const x = (index: number) => (count === 1 && windowSlots === 1 ? (left + right) / 2 : left + step * index)

  const marks: ChartShapeMark[] = []
  const markerStride = Math.max(1, Math.ceil(36 / Math.max(step, 1)))
  rows.forEach(({ style, values }, rowIndex) => {
    let d = ''
    let drawing = false
    values.forEach((value, index) => {
      if (value === undefined) { drawing = false; return }
      d += `${drawing ? 'L' : 'M'}${round(x(index))} ${round(y(value))}`
      drawing = true
    })
    if (!d) return
    marks.push({ key: `${rowIndex}-line`, kind: 'line', color: style.color, d })
    const markerPaths = values.flatMap((value, index) => {
      if (value === undefined) return []
      const alone = values[index - 1] === undefined && values[index + 1] === undefined
      const isLast = index === values.length - 1
      return alone || isLast || index % markerStride === 0
        ? [shapeMarkerPath(style.shape, x(index), y(value), isLast ? 4.5 : 3.5)]
        : []
    })
    if (markerPaths.length) {
      marks.push({ key: `${rowIndex}-markers`, kind: 'marker', color: style.color, d: markerPaths.join('') })
    }
  })

  const keyMarks = rows.map(({ style }): ChartShapeMark[] => [
    { key: 'line', kind: 'line', color: style.color, d: 'M0 8H16' },
    { key: 'marker', kind: 'marker', color: style.color, d: shapeMarkerPath(style.shape, 8, 8, 4) },
  ])

  const cell = (v: number | undefined) => (v === undefined ? labels.missing : formats.value(v))

  return {
    ...shapeFrame(
      options,
      id,
      labels,
      {
        type: 'live',
        series: rows.length,
        points: totalCount,
        ...(hasValues ? { min: formats.value(dataMin), max: formats.value(dataMax) } : {}),
      },
      'x',
      true,
    ),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: [],
    grid: hasValues ? ticks.values.map((value, index) => ({
      key: String(index),
      d: `M${left} ${round(y(value))}H${right}`,
      baseline: value === 0,
    })) : [],
    axis: hasValues ? [
      ...ticks.values.map((value, index): ChartShapeText => ({
        key: `y-${index}`,
        x: left - 8,
        y: round(y(value) + 4),
        text: tickLabels[index]!,
        anchor: 'end',
      })),
      ...categoryAxis(names, { left, right, step, x }, height - 8),
    ] : [],
    marks,
    shapeLabels: [],
    legend: rows.length > 0 && hasValues
      ? rows.map((row, index) => {
          const latest = [...row.values].reverse().find(v => v !== undefined)
          return {
            key: String(index),
            label: row.name,
            value: latest !== undefined ? formats.value(latest) : undefined,
            marks: keyMarks[index]!,
          }
        })
      : [],
    empty: hasValues ? undefined : labels.empty,
    table: rows.length && totalCount ? {
      caption: options.label,
      columns: [labels.category, ...series.map(s => s.name)],
      rows: allNames.map((header, index) => ({
        key: String(index),
        header,
        cells: series.map(s => {
          const v = s.values[index]
          return isValue(v) ? formats.value(v) : labels.missing
        }),
      })),
    } : undefined,
    domain: [low, high],
    count: hasValues ? count : 0,
    lastIndex: hasValues ? count - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const index = clamp(requested, 0, count - 1)
      const values = rows.map(row => cell(row.values[index]))
      const px = x(index)
      return {
        title: names[index]!,
        valueText: `${names[index]}: ${rows.length === 1 ? values[0] : rows.map((row, i) => `${row.name} ${values[i]}`).join(', ')}`,
        rows: rows.map((row, i) => ({ key: String(i), label: row.name, value: values[i]!, marks: keyMarks[i]! })),
        highlight: `M${round(px)} ${top}V${bottom}`,
        marks: rows.flatMap(({ style, values: vals }, i): ChartShapeMark[] => {
          const v = vals[index]
          return v === undefined ? [] : [{ key: String(i), kind: 'marker', color: style.color, d: shapeMarkerPath(style.shape, px, y(v), 6) }]
        }),
        left: `${round((px / width) * 100)}%`,
        top: `${round((top / height) * 100)}%`,
        side: px > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: px => {
      if (!hasValues || px < 0 || px > width) return undefined
      return clamp(Math.round((px - left) / Math.max(step, 1)), 0, count - 1)
    },
  }
}
