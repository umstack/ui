import { chartIdentities, chartTicks, clamp, dimension, isValue, markerPath, numberFormats, round, textWidth, truncate } from './chart.js'
import type { ChartColor, ChartIdentity, ChartValue } from './chart.js'
import { emptyShapePoint, resolveShapeLabels, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeText, ChartShapeView, ZoomableChartOptions } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed, zoomVisibleDomain, zoomVisibleYDomain } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'

export interface ScatterPoint {
  x: ChartValue
  y: ChartValue
  /** Optional bubble/weight value; scales marker radius when provided. */
  size?: ChartValue
  /** Optional individual point name (e.g. a course, student group, or city). */
  label?: string
}

export interface ScatterSeries {
  name: string
  points: readonly ScatterPoint[]
  color?: ChartColor
}

export interface ScatterChartOptions extends ZoomableChartOptions {
  series: readonly ScatterSeries[]
  /** Horizontal axis title. */
  xLabel?: string
  /** Vertical axis title. */
  yLabel?: string
  /** Custom formatter for X values and ticks. */
  formatX?: (value: number) => string
  /** Custom formatter for Y values and ticks. */
  formatY?: (value: number) => string
  xMin?: number
  xMax?: number
  yMin?: number
  yMax?: number
  /** Height in pixels, 300 by default. */
  height?: number
}

interface ResolvedScatterPoint {
  key: string
  seriesIndex: number
  seriesName: string
  style: ChartIdentity
  label: string
  x: number
  y: number
  size?: number
  px: number
  py: number
  radius: number
}

/** Two-dimensional numeric scatter plot with distinct marker shapes per series and zoom/pan support. */
export function scatterChartView(
  options: ScatterChartOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const baseFormats = numberFormats({ ...options, locale: shapeLocale(options) })
  const xFormats = options.formatX
    ? { value: options.formatX, tick: () => options.formatX! }
    : baseFormats
  const yFormats = options.formatY
    ? { value: options.formatY, tick: () => options.formatY! }
    : baseFormats

  const width = dimension(measuredWidth, 640, 140)
  const height = dimension(options.height, 300, 140)
  const seriesList = options.series ?? []
  const styles = chartIdentities(seriesList.map(({ color }) => color))

  const rawPoints: Omit<ResolvedScatterPoint, 'px' | 'py' | 'radius'>[] = []
  let dataMinX = Infinity
  let dataMaxX = -Infinity
  let dataMinY = Infinity
  let dataMaxY = -Infinity
  let minSize = Infinity
  let maxSize = -Infinity
  let hasSize = false

  seriesList.forEach((series, seriesIndex) => {
    const style = styles[seriesIndex]!
    ;(series.points ?? []).forEach((point, pointIndex) => {
      if (!isValue(point.x) || !isValue(point.y)) return
      const size = isValue(point.size) && point.size >= 0 ? point.size : undefined
      if (size !== undefined) {
        hasSize = true
        minSize = Math.min(minSize, size)
        maxSize = Math.max(maxSize, size)
      }
      dataMinX = Math.min(dataMinX, point.x)
      dataMaxX = Math.max(dataMaxX, point.x)
      dataMinY = Math.min(dataMinY, point.y)
      dataMaxY = Math.max(dataMaxY, point.y)
      rawPoints.push({
        key: `${seriesIndex}-${pointIndex}`,
        seriesIndex,
        seriesName: series.name,
        style,
        label: point.label || `${series.name} #${pointIndex + 1}`,
        x: point.x,
        y: point.y,
        size,
      })
    })
  })

  const hasValues = rawPoints.length > 0
  const baseMinX = hasValues ? (isValue(options.xMin) ? Math.min(options.xMin, dataMinX) : dataMinX) : 0
  const baseMaxX = hasValues ? (isValue(options.xMax) ? Math.max(options.xMax, dataMaxX) : dataMaxX) : 1
  const baseMinY = hasValues ? (isValue(options.yMin) ? Math.min(options.yMin, dataMinY) : dataMinY) : 0
  const baseMaxY = hasValues ? (isValue(options.yMax) ? Math.max(options.yMax, dataMaxY) : dataMaxY) : 1

  const baseTicksX = chartTicks(baseMinX, baseMaxX, clamp(Math.floor(width / 96), 3, 8))
  const baseTicksY = chartTicks(baseMinY, baseMaxY, clamp(Math.floor((height - 48) / 48), 2, 8))
  const fullLowX = baseTicksX.values[0]!
  const fullHighX = baseTicksX.values.at(-1)!
  const fullLowY = baseTicksY.values[0]!
  const fullHighY = baseTicksY.values.at(-1)!

  const zoomed = options.zoomable === true && isZoomed(zoom)
  const [visLowX, visHighX] = zoomed ? zoomVisibleDomain(fullLowX, fullHighX, zoom.x, zoom.scaleX) : [fullLowX, fullHighX]
  const [visLowY, visHighY] = zoomed ? zoomVisibleYDomain(fullLowY, fullHighY, zoom.y, zoom.scaleY) : [fullLowY, fullHighY]

  const ticksX = zoomed ? chartTicks(visLowX, visHighX, clamp(Math.floor(width / 96), 3, 8)) : baseTicksX
  const ticksY = zoomed ? chartTicks(visLowY, visHighY, clamp(Math.floor((height - 48) / 48), 2, 8)) : baseTicksY
  const lowX = zoomed ? visLowX : fullLowX
  const highX = zoomed ? visHighX : fullHighX
  const lowY = zoomed ? visLowY : fullLowY
  const highY = zoomed ? visHighY : fullHighY

  const formatTickX = xFormats.tick(ticksX)
  const formatTickY = yFormats.tick(ticksY)
  const visibleTicksY = ticksY.values.filter(v => v >= lowY - 1e-9 && v <= highY + 1e-9)
  const visibleTicksX = ticksX.values.filter(v => v >= lowX - 1e-9 && v <= highX + 1e-9)
  const yTickLabels = visibleTicksY.map(v => truncate(formatTickY(v), width * 0.3))
  const top = 14
  const bottom = height - (options.xLabel ? 44 : 28)
  const left = hasValues ? round(Math.max(36, ...yTickLabels.map(textWidth)) + (options.yLabel ? 24 : 14)) : 12
  const right = width - 16

  const spanX = highX - lowX || 1
  const spanY = highY - lowY || 1
  const toPx = (value: number) => left + ((value - lowX) / spanX) * (right - left)
  const toPy = (value: number) => bottom - ((value - lowY) / spanY) * (bottom - top)
  const radiusOf = (size: number | undefined) => {
    if (!hasSize || size === undefined) return 5
    if (maxSize <= minSize) return 7
    const ratio = Math.sqrt((size - minSize) / (maxSize - minSize))
    return round(4 + ratio * 10)
  }

  // Sort by X then Y so horizontal arrow keys sweep predictably across the chart.
  const allPoints: ResolvedScatterPoint[] = rawPoints
    .map(point => ({
      ...point,
      px: round(toPx(point.x)),
      py: round(toPy(point.y)),
      radius: radiusOf(point.size),
    }))
    .sort((a, b) => a.x - b.x || a.y - b.y || a.seriesIndex - b.seriesIndex)

  const isVisible = (p: ResolvedScatterPoint) => !zoomed || (p.x >= lowX && p.x <= highX && p.y >= lowY && p.y <= highY)
  const visiblePoints = allPoints.filter(isVisible)
  // Only the topmost of equal points can be seen or pointed at, so its readout names the others.
  let places: Map<string, number> | undefined
  const pointsAt = ({ x, y }: ResolvedScatterPoint) => {
    if (!places) {
      places = new Map()
      for (const p of allPoints) places.set(`${p.x} ${p.y}`, (places.get(`${p.x} ${p.y}`) ?? 0) + 1)
    }
    return places.get(`${x} ${y}`) ?? 1
  }

  const marks: ChartShapeMark[] = []
  seriesList.forEach((_, seriesIndex) => {
    const group = visiblePoints.filter(p => p.seriesIndex === seriesIndex)
    if (group.length === 0) return
    const style = styles[seriesIndex]!
    const d = group.map(p => markerPath(style.shape, p.px, p.py, p.radius)).join('')
    marks.push({ key: `series-${seriesIndex}`, kind: 'marker', color: style.color, d })
  })

  const keyMarks = (style: ChartIdentity): ChartShapeMark[] => [
    { key: 'marker', kind: 'marker', color: style.color, d: markerPath(style.shape, 8, 8, 4.5) },
  ]

  const xAxisTexts: ChartShapeText[] = []
  let lastEnd = -Infinity
  visibleTicksX.forEach((value, index) => {
    const text = truncate(formatTickX(value), 84)
    const half = textWidth(text) / 2
    const x = clamp(toPx(value), left + half, right - half)
    if (x - half < lastEnd + 6) return
    lastEnd = x + half
    xAxisTexts.push({ key: `x-${index}`, x: round(x), y: bottom + 18, text, anchor: 'middle' })
  })

  const xAxisTitle = options.xLabel || labels.x
  const yAxisTitle = options.yLabel || labels.y
  const shapeLabels: ChartShapeText[] = []
  if (hasValues && options.xLabel) {
    shapeLabels.push({ key: 'x-title', x: round((left + right) / 2), y: height - 6, text: options.xLabel, anchor: 'middle', role: 'title' })
  }
  if (hasValues && options.yLabel) {
    shapeLabels.push({ key: 'y-title', x: left, y: 10, text: options.yLabel, anchor: 'start', role: 'title' })
  }

  return {
    ...shapeFrame(
      options,
      id,
      labels,
      {
        type: 'scatter',
        series: seriesList.length,
        points: allPoints.length,
        ...(hasValues ? { min: yFormats.value(dataMinY), max: yFormats.value(dataMaxY) } : {}),
      },
      'both',
    ),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: [],
    grid: hasValues ? [
      ...visibleTicksY.map((value, index) => ({
        key: `hy-${index}`,
        d: `M${left} ${round(toPy(value))}H${right}`,
        baseline: value === 0,
      })),
      ...visibleTicksX.map((value, index) => ({
        key: `vx-${index}`,
        d: `M${round(toPx(value))} ${top}V${bottom}`,
        baseline: value === 0,
      })),
    ] : [],
    axis: hasValues ? [
      ...visibleTicksY.map((value, index): ChartShapeText => ({
        key: `y-${index}`,
        x: left - 8,
        y: round(toPy(value) + 4),
        text: yTickLabels[index]!,
        anchor: 'end',
      })),
      ...xAxisTexts,
    ] : [],
    marks,
    shapeLabels,
    legend: seriesList.length > 1
      ? seriesList.map((series, index) => ({ key: String(index), label: series.name, marks: keyMarks(styles[index]!) }))
      : [],
    empty: hasValues ? undefined : labels.empty,
    table: allPoints.length ? {
      caption: options.label,
      columns: [
        labels.item,
        ...(seriesList.length > 1 ? [labels.series] : []),
        xAxisTitle,
        yAxisTitle,
        ...(hasSize ? [labels.size] : []),
      ],
      rows: allPoints.map(point => ({
        key: point.key,
        header: point.label,
        cells: [
          ...(seriesList.length > 1 ? [point.seriesName] : []),
          xFormats.value(point.x),
          yFormats.value(point.y),
          ...(hasSize ? [point.size === undefined ? labels.missing : baseFormats.value(point.size)] : []),
        ],
      })),
    } : undefined,
    csv: allPoints.length ? {
      columns: [labels.item, ...(seriesList.length > 1 ? [labels.series] : []), xAxisTitle, yAxisTitle, ...(hasSize ? [labels.size] : [])],
      rows: allPoints.map(point => [
        point.label, ...(seriesList.length > 1 ? [point.seriesName] : []), point.x, point.y, ...(hasSize ? [point.size] : []),
      ]),
    } : undefined,
    zoomArea: { left, top, right, bottom },
    position: index => {
      const point = allPoints[clamp(index, 0, allPoints.length - 1)]
      return point
        ? { x: (point.x - fullLowX) / (fullHighX - fullLowX || 1), y: (fullHighY - point.y) / (fullHighY - fullLowY || 1) }
        : { x: 0.5, y: 0.5 }
    },
    isShown: index => allPoints.length > 0 && isVisible(allPoints[clamp(index, 0, allPoints.length - 1)]!),
    count: allPoints.length,
    lastIndex: Math.max(0, allPoints.length - 1),
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const point = allPoints[clamp(requested, 0, allPoints.length - 1)]!
      const others = pointsAt(point) - 1
      const xText = xFormats.value(point.x)
      const yText = yFormats.value(point.y)
      const sizeText = point.size !== undefined ? baseFormats.value(point.size) : undefined
      const rows = [
        ...(seriesList.length > 1 ? [{ key: 'series', label: labels.series, value: point.seriesName, marks: keyMarks(point.style) }] : []),
        { key: 'x', label: xAxisTitle, value: xText, marks: seriesList.length > 1 ? [] : keyMarks(point.style) },
        { key: 'y', label: yAxisTitle, value: yText, marks: [] },
        ...(sizeText ? [{ key: 'size', label: labels.size, value: sizeText, marks: [] }] : []),
        ...(others ? [{ key: 'others', label: labels.overlapping(others), value: '', marks: [] }] : []),
      ]
      return {
        title: point.label,
        valueText: `${point.label}${seriesList.length > 1 ? ` (${point.seriesName})` : ''}: ${xAxisTitle} ${xText}, ${yAxisTitle} ${yText}${sizeText ? `, ${labels.size} ${sizeText}` : ''}${others ? `, ${labels.overlapping(others)}` : ''}`,
        rows,
        highlight: `M${point.px} ${top}V${bottom}M${left} ${point.py}H${right}`,
        marks: [{
          key: 'active',
          kind: 'marker',
          color: point.style.color,
          d: markerPath(point.style.shape, point.px, point.py, point.radius + 2.5),
        }],
        left: `${round((point.px / width) * 100)}%`,
        top: `${round((clamp(point.py - 12, top, bottom - 32) / height) * 100)}%`,
        side: point.px > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: (x, y) => {
      if (!hasValues || x < left - 12 || x > right + 12 || y < top - 12 || y > bottom + 12) return undefined
      let bestIndex = -1
      let bestDist = Infinity
      allPoints.forEach((point, index) => {
        if (!isVisible(point)) return
        const dist = Math.hypot(point.px - x, point.py - y)
        if (dist < bestDist) {
          bestDist = dist
          bestIndex = index
        }
      })
      return bestIndex >= 0 && bestDist <= Math.max(24, (right - left) * 0.15) ? bestIndex : undefined
    },
    move: (index, key) => {
      if (!hasValues) return undefined
      const current = allPoints[clamp(index, 0, allPoints.length - 1)]!
      // rtl: the plot is always left to right, so arrows move the way they point.
      switch (key) {
        case 'ArrowLeft': return Math.max(0, index - 1)
        case 'ArrowRight': return Math.min(allPoints.length - 1, index + 1)
        case 'ArrowUp':
        case 'ArrowDown': {
          const up = key === 'ArrowUp'
          let best = index
          let bestScore = Infinity
          allPoints.forEach((candidate, candidateIndex) => {
            if (candidateIndex === index) return
            const dy = up ? candidate.y - current.y : current.y - candidate.y
            if (dy <= 0) return
            const score = Math.hypot(candidate.px - current.px, (candidate.py - current.py) * 0.7)
            if (score < bestScore) {
              bestScore = score
              best = candidateIndex
            }
          })
          return best
        }
        case 'Home': return 0
        case 'End': return allPoints.length - 1
        default: return undefined
      }
    },
  }
}
