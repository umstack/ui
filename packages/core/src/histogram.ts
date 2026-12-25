import { categoryAxis, chartTicks, clamp, dimension, isValue, numberFormats, round, singleColor, textWidth, truncate } from './chart.js'
import type { ChartColor, ChartValue } from './chart.js'
import {
  ShapeTextures,
  emptyShapePoint,
  rectPath,
  resolveShapeLabels,
  safeShapeId,
  shapeFrame,
} from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeOptions, ChartShapeText, ChartShapeView } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed, zoomVisibleDomain } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'

export type HistogramBinRule = number | 'auto' | 'sturges' | 'fd' | 'scott'

export interface HistogramBin {
  from: number
  to: number
  count: number
  share: number
  density: number
  label: string
}

export interface HistogramOptions extends ChartShapeOptions {
  /** Raw numeric observations. `null`, `undefined`, and non-finite values are counted as missing. */
  values: readonly ChartValue[]
  /** Number of bins or automatic binning rule. Defaults to `'auto'` (Freedman–Diaconis with Sturges fallback). */
  bins?: HistogramBinRule
  /** Explicit sorted bin boundaries; overrides `bins`, `min`, and `max`. */
  binEdges?: readonly number[]
  /** Lower bound of the histogram domain. */
  min?: number
  /** Upper bound of the histogram domain. */
  max?: number
  /** Plot probability density instead of raw frequency counts. */
  density?: boolean
  /** Palette slot (1–8), defaults to 1. */
  color?: ChartColor
  /** Plot height in pixels, 280 by default. */
  height?: number
}

function quantile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  const pos = (sorted.length - 1) * clamp(p, 0, 1)
  const base = Math.floor(pos)
  const rest = pos - base
  const next = sorted[base + 1]
  return next === undefined ? sorted[base]! : sorted[base]! + rest * (next - sorted[base]!)
}

function chooseBinCount(sorted: readonly number[], low: number, high: number, rule: HistogramBinRule): number {
  const n = sorted.length
  if (n <= 1 || high <= low) return 1
  if (typeof rule === 'number' && Number.isFinite(rule) && rule >= 1) return clamp(Math.round(rule), 1, 100)
  const sturges = Math.max(1, Math.ceil(Math.log2(n) + 1))
  if (rule === 'sturges') return clamp(sturges, 1, 60)
  const span = high - low
  if (rule === 'scott') {
    const mean = sorted.reduce((sum, v) => sum + v, 0) / n
    const variance = sorted.reduce((sum, v) => sum + (v - mean) ** 2, 0) / n
    const std = Math.sqrt(variance)
    const width = std > 0 ? (3.5 * std) / Math.cbrt(n) : 0
    return width > 0 ? clamp(Math.ceil(span / width), 2, 60) : clamp(sturges, 1, 60)
  }
  // Freedman–Diaconis ('fd' or 'auto')
  const iqr = quantile(sorted, 0.75) - quantile(sorted, 0.25)
  const width = iqr > 0 ? (2 * iqr) / Math.cbrt(n) : 0
  if (width > 0 && Number.isFinite(span / width)) return clamp(Math.ceil(span / width), 2, 60)
  return clamp(sturges, 1, 60)
}

/** Bin continuous numeric observations into frequency and density buckets. */
export function computeHistogramBins(
  values: readonly ChartValue[],
  options: Pick<HistogramOptions, 'bins' | 'binEdges' | 'min' | 'max' | 'locale' | 'formatValue' | 'labels'> = {},
): { bins: HistogramBin[]; validCount: number; missingCount: number; min?: number; max?: number; mean?: number } {
  const valid = (values ?? []).filter(isValue)
  const missingCount = (values?.length ?? 0) - valid.length
  if (valid.length === 0) return { bins: [], validCount: 0, missingCount }

  const sorted = [...valid].sort((a, b) => a - b)
  const dataMin = sorted[0]!
  const dataMax = sorted.at(-1)!
  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length
  const labels = resolveShapeLabels(options)
  const format = numberFormats({ label: '', locale: options.locale, formatValue: options.formatValue }).value

  let edges: number[] = []
  if (options.binEdges && options.binEdges.length >= 2) {
    const cleaned = [...new Set(options.binEdges.filter(isValue))].sort((a, b) => a - b)
    if (cleaned.length >= 2) edges = cleaned
  }

  if (edges.length < 2) {
    const low = isValue(options.min) ? Math.min(options.min, dataMin) : dataMin
    const high = isValue(options.max) ? Math.max(options.max, dataMax) : dataMax
    if (low === high) {
      const only = format(low)
      return {
        bins: [{ from: low, to: high, count: valid.length, share: 1, density: 1, label: only }],
        validCount: valid.length,
        missingCount,
        min: dataMin,
        max: dataMax,
        mean,
      }
    }
    const count = chooseBinCount(sorted, low, high, options.bins ?? 'auto')
    const step = (high - low) / count
    edges = Array.from({ length: count + 1 }, (_, index) => (index === count ? high : low + step * index))
  }

  const counts = new Array<number>(edges.length - 1).fill(0)
  const firstEdge = edges[0]!
  const lastEdge = edges.at(-1)!
  for (const value of sorted) {
    if (value < firstEdge || value > lastEdge) continue
    let placed = false
    for (let index = 0; index < counts.length; index++) {
      const from = edges[index]!
      const to = edges[index + 1]!
      const isLast = index === counts.length - 1
      if (value >= from && (isLast ? value <= to : value < to)) {
        counts[index]! += 1
        placed = true
        break
      }
    }
    if (!placed && value === lastEdge) counts[counts.length - 1]! += 1
  }

  const totalInBins = counts.reduce((sum, count) => sum + count, 0) || valid.length
  const bins: HistogramBin[] = counts.map((count, index) => {
    const from = edges[index]!
    const to = edges[index + 1]!
    const width = Math.max(Number.EPSILON, to - from)
    const share = totalInBins > 0 ? count / totalInBins : 0
    return {
      from,
      to,
      count,
      share,
      density: share / width,
      label: labels.range(format(Number(from.toPrecision(6))), format(Number(to.toPrecision(6)))),
    }
  })

  return { bins, validCount: valid.length, missingCount, min: dataMin, max: dataMax, mean }
}

/** Distribution of continuous values grouped into bins. */
export function histogramView(
  options: HistogramOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const formats = numberFormats({ label: options.label, locale: options.locale, formatValue: options.formatValue })
  const percent = new Intl.NumberFormat(options.locale || 'en-US', { style: 'percent', maximumFractionDigits: 1 })
  const width = dimension(measuredWidth, 640, 120)
  const height = dimension(options.height, 280, 120)
  const color = singleColor(options.color)
  const showDensity = options.density === true
  const { bins: allBins, validCount, missingCount, min, max, mean } = computeHistogramBins(options.values, options)
  const hasValues = allBins.length > 0

  let bins = allBins
  if (hasValues && options.zoomable && isZoomed(zoom) && allBins.length > 1) {
    const [startRatio, endRatio] = zoomVisibleDomain(0, allBins.length, zoom.x, zoom.scaleX)
    const startIndex = clamp(Math.floor(startRatio), 0, allBins.length - 1)
    const endIndex = clamp(Math.ceil(endRatio), startIndex + 1, allBins.length)
    bins = allBins.slice(startIndex, endIndex)
  }

  const metrics = bins.map(bin => (showDensity ? bin.density : bin.count))
  const maxMetric = metrics.length ? Math.max(...metrics) : 1
  const top = 14
  const bottom = height - 30
  const ticks = chartTicks(0, hasValues ? Math.max(0, maxMetric) : 1, clamp(Math.floor((bottom - top) / 48), 2, 8))
  const formatTick = formats.tick(ticks)
  const tickLabels = ticks.values.map(value => truncate(formatTick(value), width * 0.35))
  const left = hasValues ? round(Math.max(...tickLabels.map(textWidth)) + 14) : 12
  const right = width - 12
  const high = ticks.values.at(-1)!
  const y = (value: number) => (high > 0 ? bottom - (value / high) * (bottom - top) : bottom)
  const count = bins.length
  const step = (right - left) / Math.max(1, count)
  const gap = step >= 8 ? 1.5 : 0.5
  const barWidth = Math.max(1, step - gap)

  const textures = new ShapeTextures(safeShapeId(id))
  // Shape 1 adds a subtle diagonal hatch option when paired with forced-colors/color identity; slot 0 stays clean solid + outline.
  const barStyle = { color, shape: 0 }
  const barPaths = bins.flatMap((bin, index) => {
    const metric = showDensity ? bin.density : bin.count
    if (metric <= 0) return []
    const x = left + index * step + gap / 2
    const barTop = y(metric)
    return [rectPath(x, barTop, barWidth, Math.max(1, bottom - barTop), Math.min(3, barWidth / 3))]
  }).join('')
  const marks: ChartShapeMark[] = barPaths ? textures.fill('bar', 'histogram-bars', barStyle, barPaths) : []
  const keyMarks = textures.swatch('bar', 'key', barStyle)

  const formatDensity = (value: number) => formats.value(Number(value.toPrecision(4)))

  return {
    ...shapeFrame(
      options,
      id,
      labels,
      {
        type: 'histogram',
        series: 1,
        points: validCount,
        bins: allBins.length,
        missing: missingCount,
        ...(min !== undefined && max !== undefined ? { min: formats.value(min), max: formats.value(max) } : {}),
        ...(mean !== undefined ? { mean: formats.value(Number(mean.toPrecision(4))) } : {}),
      },
      'x',
    ),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: textures.patterns,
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
      ...categoryAxis(bins.map(bin => bin.label), { left, right, step, x: index => left + step * (index + 0.5) }, height - 8),
    ] : [],
    marks,
    shapeLabels: [],
    legend: [],
    empty: hasValues ? undefined : labels.empty,
    table: allBins.length ? {
      caption: options.label,
      columns: showDensity ? [labels.bin, labels.count, labels.share, labels.density] : [labels.bin, labels.count, labels.share],
      rows: allBins.map((bin, index) => ({
        key: String(index),
        header: bin.label,
        cells: showDensity
          ? [formats.value(bin.count), percent.format(bin.share), formatDensity(bin.density)]
          : [formats.value(bin.count), percent.format(bin.share)],
      })),
    } : undefined,
    count: hasValues ? bins.length : 0,
    lastIndex: hasValues ? bins.length - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const index = clamp(requested, 0, bins.length - 1)
      const bin = bins[index]!
      const countText = formats.value(bin.count)
      const shareText = percent.format(bin.share)
      const xCenter = left + step * (index + 0.5)
      const colLeft = round(left + step * index)
      const rows = [
        { key: 'count', label: labels.count, value: countText, marks: keyMarks },
        { key: 'share', label: labels.share, value: shareText, marks: [] },
        ...(showDensity ? [{ key: 'density', label: labels.density, value: formatDensity(bin.density), marks: [] }] : []),
      ]
      return {
        title: bin.label,
        valueText: `${bin.label}: ${countText} (${shareText})`,
        rows,
        highlight: rectPath(colLeft, top, step, bottom - top),
        marks: [],
        left: `${round((xCenter / width) * 100)}%`,
        top: `${round((top / height) * 100)}%`,
        side: xCenter > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: x => {
      if (!hasValues || x < 0 || x > width) return undefined
      return clamp(Math.floor((x - left) / step), 0, bins.length - 1)
    },
  }
}
