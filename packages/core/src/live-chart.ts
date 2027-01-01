import { categoryAxis, chartIdentities, chartTicks, clamp, dimension, isValue, markerPath, numberFormats, round, textWidth, truncate } from './chart.js'
import type { ChartSeries, ChartValue } from './chart.js'
import { emptyShapePoint, resolveShapeLabels, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeText, ChartShapeView, ZoomableChartOptions } from './chart-shapes-base.js'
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
  let dataMin = Infinity
  let dataMax = -Infinity
  for (const value of values) {
    if (!isValue(value)) continue
    dataMin = Math.min(dataMin, value)
    dataMax = Math.max(dataMax, value)
  }
  if (dataMin > dataMax) { dataMin = 0; dataMax = 1 }
  const zero = options.zeroBaseline === true
  const padding = clamp(isValue(options.padding) ? options.padding : 0.15, 0, 1)
  const shrinkRate = clamp(isValue(options.shrinkRate) ? options.shrinkRate : 0.08, 0, 0.5)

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

/** A sample waiting in or shown by a `LiveChartBuffer`. */
interface LiveSample {
  category: string
  values: readonly ChartValue[]
  at?: number
}

/** Rolling buffer of a fixed size. While it is paused, new samples wait and the shown ones stay. */
export class LiveChartBuffer {
  private readonly series: readonly Pick<ChartSeries, 'name' | 'color'>[]
  private readonly windowSize: number
  private readonly maxPending: number
  private samples: LiveSample[] = []
  private pending: LiveSample[] = []
  private pausedState = false

  constructor(
    series: readonly Pick<ChartSeries, 'name' | 'color'>[],
    options: { windowSize?: number; maxPending?: number } = {},
  ) {
    const size = (value: number | undefined, fallback: number, min: number, max: number) =>
      clamp(Math.round(isValue(value) ? value : fallback), min, max)
    this.series = series.map(({ name, color }) => ({ name, color }))
    this.windowSize = size(options.windowSize, 30, 2, 500)
    // Fewer than a window of waiting samples would leave a hole after the pause.
    this.maxPending = Math.max(this.windowSize, size(options.maxPending, 500, 10, 5000))
  }

  /**
   * Add a sample. Pass its time as `at` (any growing number, such as milliseconds) when samples can arrive late or
   * twice: a late one takes its place, one older than the full window is dropped, and the same time replaces its sample.
   */
  push(category: string, values: readonly ChartValue[], at?: number) {
    const sample: LiveSample = { category, values: [...values], at: isValue(at) ? at : undefined }
    if (!this.pausedState) return this.append(sample)
    this.pending.push(sample)
    if (this.pending.length > this.maxPending) this.pending.shift()
  }

  pause() {
    this.pausedState = true
  }

  resume() {
    this.pausedState = false
    for (const sample of this.pending.splice(0)) this.append(sample)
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
    this.samples = []
    this.pending = []
  }

  snapshot(): LiveBufferSnapshot {
    return {
      categories: this.samples.map(({ category }) => category),
      series: this.series.map(({ name, color }, index) => ({
        name,
        color,
        values: this.samples.map(({ values }) => values[index] ?? null),
      })),
      paused: this.pausedState,
      pendingCount: this.pending.length,
    }
  }

  private append(sample: LiveSample) {
    const { at } = sample
    let index = this.samples.length
    if (at !== undefined) {
      while (index > 0 && (this.samples[index - 1]!.at ?? -Infinity) >= at) index--
      if (this.samples[index]?.at === at) {
        this.samples[index] = sample
        return
      }
    }
    this.samples.splice(index, 0, sample)
    if (this.samples.length > this.windowSize) this.samples.shift()
  }
}

export interface LiveChartOptions extends ZoomableChartOptions {
  categories: readonly string[]
  series: readonly ChartSeries[]
  /**
   * Fixed number of horizontal slots, so that new samples do not stretch the X axis. With more samples only the latest
   * ones are drawn. Defaults to the number of samples, but at least 20.
   */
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
  /** Controlled pause. A paused chart keeps the samples it shows and continues with the latest data after the pause. */
  paused?: boolean
  /** Number of samples that wait during the pause, shown beside the controls. */
  pendingCount?: number
  /** Minimum Y-axis label gutter in pixels so tick label widths never shift the plot. Defaults to `56`. */
  gutterWidth?: number
  /** Height in pixels, 280 by default. */
  height?: number
}

/** What a live chart carries from one drawing to the next: the samples it shows and the range of its value axis. */
export interface LiveChartMemory {
  /** Identifies the data. Drawing the same data again changes nothing, for example after a resize. */
  key: string
  domain?: readonly [number, number]
  categories: readonly string[]
  series: readonly ChartSeries[]
}

function remember(options: LiveChartOptions, memory: LiveChartMemory | undefined): LiveChartMemory {
  const series = options.series ?? []
  const total = Math.max(options.categories?.length ?? 0, ...series.map(({ values }) => values.length))
  const start = isValue(options.windowSize) && options.windowSize > 0
    ? Math.max(0, total - Math.max(2, Math.round(options.windowSize)))
    : 0
  const categories = Array.from({ length: total - start }, (_, index) => options.categories?.[start + index] ?? String(start + index + 1))
  // Copies: the owner may keep pushing into its arrays while the chart is paused.
  const shown = series.map(({ name, color, values }) => ({ name, color, values: categories.map((_, index) => values[start + index]) }))
  const { yMin, yMax, domainPadding, zeroBaseline, shrinkRate } = options
  const key = JSON.stringify([categories, shown, yMin, yMax, domainPadding, zeroBaseline, shrinkRate])
  if (memory?.key === key) return memory
  const values = shown.flatMap(item => item.values)
  return {
    key,
    categories,
    series: shown,
    // Without any value the axis keeps its range for the next one.
    domain: values.some(isValue) ? stabilizeLiveDomain(values, {
      min: yMin, max: yMax, padding: domainPadding, zeroBaseline, shrinkRate, previousDomain: memory?.domain,
    }) : memory?.domain,
  }
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export function liveChartView(
  options: LiveChartOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
  memory?: LiveChartMemory,
  paused = false,
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const formats = numberFormats({ ...options, locale: shapeLocale(options) })
  const width = dimension(measuredWidth, 640, 140)
  const height = dimension(options.height, 280, 140)
  const isPaused = options.paused ?? paused
  const current = isPaused && memory ? memory : remember(options, memory)
  const { series, categories: allNames } = current
  const totalCount = allNames.length
  const windowSlots = Math.max(totalCount, dimension(options.windowSize, 20, 2))
  const styles = chartIdentities(series.map(s => s.color))

  // Slice visible window when zoomed along X.
  let startIndex = 0
  let endIndex = totalCount
  if (totalCount > 1 && options.zoomable && isZoomed(zoom)) {
    const [startRatio, endRatio] = zoomVisibleDomain(0, totalCount - 1, zoom.x, zoom.scaleX)
    startIndex = clamp(Math.floor(Number(startRatio.toFixed(6))), 0, totalCount - 1)
    endIndex = clamp(Math.ceil(Number(endRatio.toFixed(6))) + 1, startIndex + 2, totalCount)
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

  let dataMin = Infinity
  let dataMax = -Infinity
  for (const { values } of series) {
    for (const value of values) {
      if (!isValue(value)) continue
      dataMin = Math.min(dataMin, value)
      dataMax = Math.max(dataMax, value)
    }
  }
  const hasValues = dataMin <= dataMax
  const domain = current.domain ?? [0, 1]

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
        ? [markerPath(style.shape, x(index), y(value), isLast ? 4.5 : 3.5)]
        : []
    })
    if (markerPaths.length) {
      marks.push({ key: `${rowIndex}-markers`, kind: 'marker', color: style.color, d: markerPaths.join('') })
    }
  })

  const keyMarks = rows.map(({ style }): ChartShapeMark[] => [
    { key: 'line', kind: 'line', color: style.color, d: 'M0 8H16' },
    { key: 'marker', kind: 'marker', color: style.color, d: markerPath(style.shape, 8, 8, 4) },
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
          const latest = [...series[index]!.values].reverse().find(isValue)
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
    csv: rows.length && totalCount ? {
      columns: [labels.category, ...series.map(s => s.name)],
      rows: allNames.map((name, index) => [name, ...series.map(s => s.values[index])]),
    } : undefined,
    memory: current,
    paused: options.paused,
    liveStatus: isPaused ? labels.liveStatus(true, options.pendingCount ?? 0) : undefined,
    samples: allNames,
    zoomArea: { left, top, right, bottom },
    isShown: index => index >= startIndex && index < endIndex,
    position: index => ({ x: totalCount > 1 ? index / (totalCount - 1) : 0.5, y: 0.5 }),
    count: hasValues ? totalCount : 0,
    lastIndex: hasValues ? totalCount - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const index = clamp(requested - startIndex, 0, count - 1)
      const values = rows.map(row => cell(row.values[index]))
      const px = x(index)
      return {
        title: names[index]!,
        valueText: `${names[index]}: ${rows.length === 1 ? values[0] : rows.map((row, i) => `${row.name} ${values[i]}`).join(', ')}`,
        rows: rows.map((row, i) => ({ key: String(i), label: row.name, value: values[i]!, marks: keyMarks[i]! })),
        highlight: `M${round(px)} ${top}V${bottom}`,
        marks: rows.flatMap(({ style, values: vals }, i): ChartShapeMark[] => {
          const v = vals[index]
          return v === undefined ? [] : [{ key: String(i), kind: 'marker', color: style.color, d: markerPath(style.shape, px, y(v), 6) }]
        }),
        left: `${round((px / width) * 100)}%`,
        top: `${round((top / height) * 100)}%`,
        side: px > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: px => {
      if (!hasValues || px < 0 || px > width) return undefined
      return startIndex + clamp(Math.round((px - left) / step), 0, count - 1)
    },
  }
}
