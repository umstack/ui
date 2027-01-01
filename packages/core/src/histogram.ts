import { categoryAxis, ChartTextures, chartTicks, clamp, dimension, isValue, numberFormats, round, safeId, singleColor, textWidth, truncate } from './chart.js'
import type { ChartColor, ChartValue } from './chart.js'
import { emptyShapePoint, rectPath, resolveShapeLabels, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeText, ChartShapeView, ZoomableChartOptions } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed, zoomVisibleItems } from './chart-zoom.js'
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

export interface HistogramOptions extends ZoomableChartOptions {
  /** Raw numeric observations. `null`, `undefined`, and non-finite values are counted as missing. */
  values: readonly ChartValue[]
  /** Number of bins (1 to 100) or automatic binning rule. Defaults to `'auto'` (Freedman–Diaconis with Sturges fallback). */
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
  if (high <= low) return 1
  if (typeof rule === 'number' && Number.isFinite(rule) && rule >= 1) return clamp(Math.round(rule), 1, 100)
  if (n <= 1) return 1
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
  options: Pick<HistogramOptions, 'bins' | 'binEdges' | 'min' | 'max' | 'locale' | 'formatValue' | 'labels' | 'i18n'> = {},
): { bins: HistogramBin[]; validCount: number; missingCount: number; outsideCount: number; min?: number; max?: number; mean?: number } {
  const valid = (values ?? []).filter(isValue)
  const missingCount = (values?.length ?? 0) - valid.length
  if (valid.length === 0) return { bins: [], validCount: 0, missingCount, outsideCount: 0 }

  const sorted = [...valid].sort((a, b) => a - b)
  const dataMin = sorted[0]!
  const dataMax = sorted.at(-1)!
  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length
  const labels = resolveShapeLabels(options)
  const format = numberFormats({ ...options, locale: shapeLocale(options) }).value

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
        outsideCount: 0,
        min: dataMin,
        max: dataMax,
        mean,
      }
    }
    const count = chooseBinCount(sorted, low, high, options.bins ?? 'auto')
    // Dividing first keeps an extreme span finite.
    const step = high / count - low / count
    // Without rounding, a border meant to be 0.3 becomes 0.30000000000000004, and the value 0.3 lands one bin too low.
    const rounded = step > Math.max(Math.abs(low), Math.abs(high)) * 1e-9
    edges = Array.from({ length: count + 1 }, (_, index) => {
      if (index === 0) return low
      if (index === count) return high
      const edge = low + step * index
      return rounded ? Number(edge.toPrecision(12)) : edge
    })
  }

  const counts = new Array<number>(edges.length - 1).fill(0)
  const firstEdge = edges[0]!
  const lastEdge = edges.at(-1)!
  let bin = 0
  for (const value of sorted) {
    if (value < firstEdge || value > lastEdge) continue
    // A bin holds its lower border; the last one holds both. Values are sorted, so the bin only moves forward.
    while (bin < counts.length - 1 && value >= edges[bin + 1]!) bin++
    counts[bin]! += 1
  }

  const totalInBins = counts.reduce((sum, count) => sum + count, 0)
  // Enough decimals to tell neighboring borders apart, and no more.
  const narrowest = Math.min(...counts.map((_, index) => edges[index + 1]! - edges[index]!))
  const digits = clamp(2 - Math.floor(Math.log10(narrowest)), 0, 12)
  const border = (value: number) => format(Number(value.toFixed(Number.isFinite(digits) ? digits : 0)))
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
      label: labels.range(border(from), border(to)),
    }
  })

  return { bins, validCount: valid.length, missingCount, outsideCount: valid.length - totalInBins, min: dataMin, max: dataMax, mean }
}

/** Distribution of continuous values grouped into bins. */
export function histogramView(
  options: HistogramOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const formats = numberFormats({ ...options, locale: shapeLocale(options) })
  const percent = new Intl.NumberFormat(shapeLocale(options), { style: 'percent', maximumFractionDigits: 1 })
  const width = dimension(measuredWidth, 640, 120)
  const height = dimension(options.height, 280, 120)
  const color = singleColor(options.color)
  const showDensity = options.density === true
  const { bins: allBins, validCount, missingCount, outsideCount, min, max, mean } = computeHistogramBins(options.values, options)
  const hasValues = allBins.length > 0

  let bins = allBins
  // Positions count from the first bin of all, so a zoom never moves the reader to another bin.
  let offset = 0
  if (hasValues && options.zoomable && isZoomed(zoom) && allBins.length > 1) {
    const [start, end] = zoomVisibleItems(allBins.length, zoom.x, zoom.scaleX)
    offset = start
    bins = allBins.slice(start, end)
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

  const textures = new ChartTextures(safeId(id))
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
        points: validCount - outsideCount,
        outside: outsideCount,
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
    csv: allBins.length ? {
      columns: [labels.bin, labels.count, labels.share, ...(showDensity ? [labels.density] : [])],
      rows: allBins.map(bin => [bin.label, bin.count, bin.share, ...(showDensity ? [bin.density] : [])]),
    } : undefined,
    zoomArea: { left, top, right, bottom },
    isShown: index => index >= offset && index < offset + bins.length,
    position: index => ({ x: (index + 0.5) / Math.max(1, allBins.length), y: 0.5 }),
    count: allBins.length,
    lastIndex: Math.max(0, allBins.length - 1),
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const bin = allBins[clamp(requested, 0, allBins.length - 1)]!
      const index = clamp(requested - offset, 0, bins.length - 1)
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
      return offset + clamp(Math.floor((x - left) / step), 0, bins.length - 1)
    },
  }
}
