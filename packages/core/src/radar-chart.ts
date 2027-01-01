import { chartIdentities, createValueScale, dimension, isValue, markerPath, numberFormats, round, textWidth, truncate, TURN } from './chart.js'
import type { ChartIdentity, ChartSeries } from './chart.js'
import { emptyShapePoint, ownShapeLabels, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeCommonLabels, ChartShapeMark, ChartShapeOptions, ChartShapeText, ChartShapeView } from './chart-shapes-base.js'
import { labelTable } from './i18n/labels.js'

export interface RadarChartSummary {
  type: 'radar'
  series: number
  categories: number
  /** Formatted extremes; absent without values. */
  min?: string
  max?: string
}

export interface RadarChartOwnLabels {
  summary: (summary: RadarChartSummary) => string
}

/** Every string of a radar chart. */
export type RadarChartLabels = ChartShapeCommonLabels & RadarChartOwnLabels

export interface RadarChartOptions extends Omit<ChartShapeOptions, 'labels'> {
  /** Names of the spokes, clockwise from the top. Three or more make a shape. */
  categories: readonly string[]
  /** One value per category and series. All categories share one scale. */
  series: readonly ChartSeries[]
  /** Value of the center. Lower values in the data move it down. Defaults to 0. */
  min?: number
  /** Value of the outer ring. Higher values in the data move it up. */
  max?: number
  /** Draw lines and markers without filled areas. */
  hideArea?: boolean
  /** Height in pixels, 320 by default. */
  height?: number
  labels?: Partial<RadarChartLabels>
}

const radarLabels = /* @__PURE__ */ labelTable<RadarChartOwnLabels>(i18n => ({
  summary: ({ series, categories, min, max }) => i18n.t('radarChart.summary', 'Radar chart with {series} and {categories}{values}', {
    series: i18n.t('chart.unitSeries', { one: '{count} series', other: '{count} series' }, { count: series }),
    categories: i18n.t('chart.unitCategory', { one: '{count} category', other: '{count} categories' }, { count: categories }),
    values: min === undefined || max === undefined ? '' : i18n.t('chart.valuesRange', ', values from {min} to {max}', { min, max }),
  }),
}))

interface Spot { x: number; y: number }

/** Several measures of a few subjects around one center. */
export function radarChartView(options: RadarChartOptions, id: string, measuredWidth?: number): ChartShapeView {
  const labels = ownShapeLabels(options, radarLabels)
  const formats = numberFormats({ ...options, locale: shapeLocale(options) })
  const series = options.series ?? []
  const names = [...(options.categories ?? [])]
  const count = Math.max(names.length, ...series.map(({ values }) => (values ?? []).length))
  while (names.length < count) names.push(String(names.length + 1))

  const width = dimension(measuredWidth, 640, 180)
  const height = dimension(options.height, 320, 160)
  const centerX = round(width / 2)
  const centerY = round(height / 2)
  const edge = 24
  const longest = names.reduce((wide, name) => Math.max(wide, textWidth(name)), 0)
  // Long names get a part of the width and are shortened after it, so that the drawing keeps its size.
  const sideRoom = Math.min(longest, width * 0.24) + 16
  const radius = Math.max(24, Math.min(height / 2 - edge, width / 2 - sideRoom))

  let low = Infinity
  let high = -Infinity
  const identities = chartIdentities(series.map(({ color }) => color))
  const rows = series.map(({ name, values }, index) => {
    const known = names.map((_, position) => {
      const value = (values ?? [])[position]
      if (!isValue(value)) return undefined
      low = Math.min(low, value)
      high = Math.max(high, value)
      return value
    })
    const style: ChartIdentity = identities[index] ?? { color: '1', shape: 0 }
    const keyMarks: ChartShapeMark[] = [
      { key: 'line', kind: 'line', color: style.color, d: 'M0 8H16' },
      { key: 'marker', kind: 'marker', color: style.color, d: markerPath(style.shape, 8, 8, 4) },
    ]
    return { key: String(index), name, values: known, style, keyMarks }
  })
  const hasValues = low <= high

  const scale = createValueScale({
    min: low, max: high, hasValues, top: 0, bottom: radius, maxLabelWidth: radius, zeroBaseline: true, formats,
    explicitMin: options.min, explicitMax: options.max,
  })
  const at = (index: number, distance: number): Spot => {
    const angle = (index / Math.max(1, count)) * TURN
    return { x: centerX + Math.sin(angle) * distance, y: centerY - Math.cos(angle) * distance }
  }
  const text = ({ x, y }: Spot) => `${round(x)} ${round(y)}`
  const distanceOf = (value: number) => radius - scale.y(value)
  const ring = (distance: number) => (count < 3
    ? markerPath(0, centerX, centerY, round(distance))
    : `M${names.map((_, index) => text(at(index, distance))).join('L')}Z`)

  const areas: ChartShapeMark[] = []
  const lines: ChartShapeMark[] = []
  const markers: ChartShapeMark[] = []
  const spotsOf = rows.map(({ key, values, style }) => {
    const spots = values.map((value, index) => (value === undefined ? undefined : at(index, distanceOf(value))))
    const known = spots.filter(spot => spot !== undefined)
    if (known.length === 0) return spots
    const closed = count >= 3 && known.length === count
    let d = ''
    if (closed) d = `M${known.map(text).join('L')}Z`
    else {
      // A missing value opens the outline, and nothing is filled: the area would show a value that nobody measured.
      spots.forEach((spot, index) => {
        const next = spots[(index + 1) % count]
        if (spot !== undefined && next !== undefined && index + 1 < (count < 3 ? count : count + 1)) d += `M${text(spot)}L${text(next)}`
      })
    }
    if (closed && options.hideArea !== true) areas.push({ key: `area-${key}`, kind: 'area', color: style.color, d })
    if (d) lines.push({ key: `line-${key}`, kind: 'line', color: style.color, d })
    markers.push({ key: `marker-${key}`, kind: 'marker', color: style.color, d: known.map(({ x, y }) => markerPath(style.shape, x, y, 4)).join('') })
    return spots
  })

  // A name that would cover another one is left out. The readout and the table still have it.
  const placed: { left: number; right: number; y: number }[] = []
  const categoryNames: ChartShapeText[] = []
  if (hasValues) {
    names.forEach((name, index) => {
      const angle = (index / count) * TURN
      const sine = Math.sin(angle)
      const { x, y } = at(index, radius + 12)
      const anchor = Math.abs(sine) < 0.01 ? 'middle' : sine > 0 ? 'start' : 'end'
      const shown = truncate(name, anchor === 'middle' ? Math.min(160, width - 16) : Math.max(12, anchor === 'start' ? width - x - 2 : x - 2))
      const size = textWidth(shown)
      const left = anchor === 'middle' ? x - size / 2 : anchor === 'start' ? x : x - size
      const baseline = round(y + 4 - Math.cos(angle) * 4)
      if (placed.some(other => left < other.right + 6 && left + size > other.left - 6 && Math.abs(baseline - other.y) < 14)) return
      placed.push({ left, right: left + size, y: baseline })
      categoryNames.push({ key: `category-${index}`, x: round(x), y: baseline, text: shown, anchor })
    })
  }

  return {
    ...shapeFrame(options, id, labels, {
      type: 'radar', series: series.length, categories: count,
      ...(hasValues && { min: formats.value(low), max: formats.value(high) }),
    }),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: [],
    grid: hasValues ? [
      ...scale.ticks.values.flatMap((value, index) => {
        const distance = distanceOf(value)
        return distance > 0.5 ? [{ key: `ring-${index}`, d: ring(distance), baseline: value === 0 }] : []
      }),
      ...names.map((_, index) => ({ key: `spoke-${index}`, d: `M${centerX} ${centerY}L${text(at(index, radius))}`, baseline: false })),
    ] : [],
    axis: hasValues ? [
      ...scale.ticks.values.map((value, index): ChartShapeText => ({
        key: `tick-${index}`, x: round(centerX - 6), y: round(centerY - distanceOf(value) + 4), text: scale.labels[index] ?? '', anchor: 'end', role: 'axis',
      })),
      ...categoryNames,
    ] : [],
    marks: [...areas, ...lines, ...markers],
    shapeLabels: [],
    legend: rows.length > 1 ? rows.map(({ key, name, keyMarks }) => ({ key, label: name, marks: keyMarks })) : [],
    empty: hasValues ? undefined : labels.empty,
    table: count > 0 && rows.length > 0 ? {
      caption: options.label,
      columns: [labels.category, ...rows.map(({ name }) => name)],
      rows: names.map((name, index) => ({
        key: String(index),
        header: name,
        cells: rows.map(({ values }) => {
          const value = values[index]
          return value === undefined ? labels.missing : formats.value(value)
        }),
      })),
    } : undefined,
    csv: count > 0 && rows.length > 0 ? {
      columns: [labels.category, ...rows.map(({ name }) => name)],
      rows: names.map((name, index) => [name, ...rows.map(({ values }) => values[index] ?? null)]),
    } : undefined,
    count: hasValues ? count : 0,
    lastIndex: hasValues ? count - 1 : 0,
    point: requested => {
      const index = Math.min(Math.max(requested, 0), count - 1)
      const name = names[index]
      if (!hasValues || name === undefined) return emptyShapePoint(labels.empty)
      const tip = at(index, radius)
      const values = rows.map(({ key, name: label, values: known, keyMarks }) => {
        const value = known[index]
        return { key, label, value: value === undefined ? labels.missing : formats.value(value), marks: keyMarks }
      })
      return {
        title: name,
        valueText: `${name}: ${values.map(({ label, value }) => `${label} ${value}`).join(', ')}`,
        rows: values,
        highlight: `M${centerX} ${centerY}L${text(tip)}`,
        marks: rows.flatMap(({ key, style }, row): ChartShapeMark[] => {
          const spot = (spotsOf[row] ?? [])[index]
          return spot === undefined ? [] : [{ key, kind: 'marker', color: style.color, d: markerPath(style.shape, spot.x, spot.y, 6) }]
        }),
        left: `${round((tip.x / width) * 100)}%`,
        top: `${round((Math.min(tip.y, height * 0.6) / height) * 100)}%`,
        side: tip.x > centerX + 1 ? 'start' : 'end',
      }
    },
    indexAt: (x, y) => {
      const distance = Math.hypot(x - centerX, y - centerY)
      if (!hasValues || distance > radius + 24) return undefined
      // All spokes meet in the center, so it keeps the one being read.
      if (distance < 4) return null
      const turn = (Math.atan2(x - centerX, centerY - y) + TURN) % TURN
      return Math.round((turn / TURN) * count) % count
    },
  }
}
