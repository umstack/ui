import { clamp, dimension, isValue, numberFormats, round, singleColor } from './chart.js'
import type { ChartColor, ChartValue } from './chart.js'
import {
  ShapeTextures,
  emptyShapePoint,
  resolveShapeLabels,
  safeShapeId,
  shapeFrame,
  shapeIdentities,
} from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeOptions, ChartShapeText, ChartShapeView } from './chart-shapes-base.js'

export interface GaugeZone {
  from: number
  to: number
  label: string
  color?: ChartColor
}

export interface GaugeOptions extends ChartShapeOptions {
  /** Current value displayed by the gauge. */
  value: ChartValue
  /** Minimum value of the scale. Defaults to 0. */
  min?: number
  /** Maximum value of the scale. Defaults to 100. */
  max?: number
  /** Unit suffix shown beside the value (e.g. `%`, `ms`, `km/h`). */
  unit?: string
  /** Optional target marker drawn across the arc. */
  target?: number
  /** Optional label for the target value. */
  targetLabel?: string
  /** Named threshold zones along the scale; each gets a distinct texture and legend entry. */
  zones?: readonly GaugeZone[]
  /** Palette slot (1–8) for the active arc when zones are absent. Defaults to 1. */
  color?: ChartColor
  /** Diameter in pixels, 240 by default. */
  size?: number
  /** Start angle in degrees relative to 12 o'clock. Defaults to -125. */
  startAngle?: number
  /** End angle in degrees relative to 12 o'clock. Defaults to 125. */
  endAngle?: number
}

const DEG = Math.PI / 180

function polar(cx: number, cy: number, radius: number, angleDeg: number): [number, number] {
  const rad = angleDeg * DEG
  return [round(cx + Math.sin(rad) * radius), round(cy - Math.cos(rad) * radius)]
}

function arcBand(cx: number, cy: number, outer: number, inner: number, startDeg: number, endDeg: number): string {
  const span = Math.abs(endDeg - startDeg)
  if (span <= 0.1) return ''
  const clampedEnd = span >= 359.5 ? startDeg + 359.5 : endDeg
  const large = Math.abs(clampedEnd - startDeg) > 180 ? 1 : 0
  const [x1, y1] = polar(cx, cy, outer, startDeg)
  const [x2, y2] = polar(cx, cy, outer, clampedEnd)
  const [x3, y3] = polar(cx, cy, inner, clampedEnd)
  const [x4, y4] = polar(cx, cy, inner, startDeg)
  return `M${x1} ${y1}A${round(outer)} ${round(outer)} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${round(inner)} ${round(inner)} 0 ${large} 0 ${x4} ${y4}Z`
}

/** Arc gauge with optional named threshold zones, target tick, needle, native meter, and data table. */
export function gaugeView(options: GaugeOptions, id: string): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const format = numberFormats({ label: options.label, locale: options.locale, formatValue: options.formatValue }).value
  const percent = new Intl.NumberFormat(options.locale || 'en-US', { style: 'percent', maximumFractionDigits: 1 })
  const size = dimension(options.size, 240, 140)
  const height = round(size * 0.82)
  const cx = round(size / 2)
  const cy = round(size * 0.52)
  const outer = round(size * 0.41)
  const inner = round(outer * 0.72)

  const rawMin = isValue(options.min) ? options.min : 0
  const rawMax = isValue(options.max) ? options.max : 100
  const min = Math.min(rawMin, rawMax)
  const max = rawMin === rawMax ? min + 100 : Math.max(rawMin, rawMax)
  const span = max - min

  const startAngle = isValue(options.startAngle) ? clamp(options.startAngle, -175, 0) : -125
  const endAngle = isValue(options.endAngle) ? clamp(options.endAngle, startAngle + 30, 175) : 125
  const angleFor = (value: number) => startAngle + ((clamp(value, min, max) - min) / span) * (endAngle - startAngle)

  const numericValue: number | undefined = isValue(options.value) ? options.value : undefined
  const hasValue = numericValue !== undefined
  const clampedValue = numericValue !== undefined ? clamp(numericValue, min, max) : min
  // The needle stops at the end of the scale, but the text tells the true share.
  const share = numericValue !== undefined ? (numericValue - min) / span : 0
  const withUnit = (v: number) => (options.unit ? `${format(v)} ${options.unit}`.trim() : format(v))
  const valueTextFormatted = numericValue !== undefined ? withUnit(numericValue) : labels.missing

  const zones = (options.zones ?? [])
    .filter(zone => isValue(zone.from) && isValue(zone.to) && zone.to > zone.from)
    .map(zone => ({
      ...zone,
      from: clamp(zone.from, min, max),
      to: clamp(zone.to, min, max),
    }))
    .filter(zone => zone.to > zone.from)

  const zoneStyles = shapeIdentities(zones.map(z => z.color))
  const textures = new ShapeTextures(safeShapeId(id))
  // A value on a border belongs to the zone that starts there. Beyond the scale the outermost zone stays active.
  const zoneAt = (value: number) => {
    const inside = zones.findIndex(zone => value >= zone.from && value < zone.to)
    return inside >= 0 ? inside : zones.findIndex(zone => value === zone.to)
  }
  const activeZoneIndex = hasValue ? zoneAt(clampedValue) : -1
  const activeZone = activeZoneIndex >= 0 ? zones[activeZoneIndex] : undefined
  const color = activeZoneIndex >= 0 ? zoneStyles[activeZoneIndex]!.color : singleColor(options.color)

  const marks: ChartShapeMark[] = []
  // Background track
  marks.push({ key: 'track', kind: 'track', color, d: arcBand(cx, cy, outer, inner, startAngle, endAngle) })

  // Threshold zones with distinct textures so color is never the sole indicator
  zones.forEach((zone, index) => {
    const style = zoneStyles[index]!
    const d = arcBand(cx, cy, outer, inner, angleFor(zone.from), angleFor(zone.to))
    if (d) marks.push(...textures.fill('slice', `zone-${index}`, style, d))
  })

  // Active value arc (drawn over track when no zones, or as a crisp inner accent ring when zones exist)
  if (hasValue && clampedValue > min) {
    const valAngle = angleFor(clampedValue)
    const arcOuter = zones.length > 0 ? inner - 3 : outer
    const arcInner = zones.length > 0 ? inner - 9 : inner
    const d = arcBand(cx, cy, arcOuter, arcInner, startAngle, valAngle)
    if (d) marks.push({ key: 'value-arc', kind: 'arc', color, d })
  }

  // Target tick mark
  const hasTarget = isValue(options.target)
  if (hasTarget) {
    const targetAngle = angleFor(options.target!)
    const [tx1, ty1] = polar(cx, cy, outer + 5, targetAngle)
    const [tx2, ty2] = polar(cx, cy, inner - 5, targetAngle)
    marks.push({ key: 'target', kind: 'target', color, d: `M${tx1} ${ty1}L${tx2} ${ty2}` })
  }

  // Crisp needle pointing to current value
  if (hasValue) {
    const needleAngle = angleFor(clampedValue)
    const [tipX, tipY] = polar(cx, cy, outer - 2, needleAngle)
    const [leftX, leftY] = polar(cx, cy, 5, needleAngle - 90)
    const [rightX, rightY] = polar(cx, cy, 5, needleAngle + 90)
    marks.push({
      key: 'needle',
      kind: 'needle',
      color,
      d: `M${leftX} ${leftY}L${tipX} ${tipY}L${rightX} ${rightY}Z`,
    })
  }

  // Scale tick labels: min, mid, max
  const midValue = min + span / 2
  const tickPoints: { key: string; value: number; angle: number }[] = [
    { key: 'min', value: min, angle: startAngle },
    { key: 'mid', value: midValue, angle: (startAngle + endAngle) / 2 },
    { key: 'max', value: max, angle: endAngle },
  ]
  const axis: ChartShapeText[] = tickPoints.map(({ key, value, angle }) => {
    const [tx, ty] = polar(cx, cy, outer + 14, angle)
    const anchor: ChartShapeText['anchor'] = angle < -20 ? 'end' : angle > 20 ? 'start' : 'middle'
    return { key, x: tx, y: round(ty + 4), text: format(value), anchor, role: 'gauge-tick' }
  })

  const shapeLabels: ChartShapeText[] = hasValue
    ? [
        { key: 'value', x: cx, y: round(cy + outer * 0.42), text: valueTextFormatted, anchor: 'middle', role: 'gauge-value' },
        {
          key: 'sub',
          x: cx,
          y: round(cy + outer * 0.62),
          text: activeZone ? `${activeZone.label} (${percent.format(share)})` : percent.format(share),
          anchor: 'middle',
          role: 'gauge-sub',
        },
      ]
    : []

  const legend = zones.map((zone, index) => ({
    key: `zone-${index}`,
    label: zone.label,
    value: labels.range(format(zone.from), format(zone.to)),
    marks: textures.swatch('slice', `zone-key-${index}`, zoneStyles[index]!),
  }))

  // Interactive entries: current value + each zone (so keyboard & pointer can inspect both).
  const entries = [
    {
      title: options.label,
      valueText: `${options.label}: ${valueTextFormatted} (${percent.format(share)})${activeZone ? `, ${activeZone.label}` : ''}${
        hasTarget ? `, ${options.targetLabel || labels.target} ${withUnit(options.target!)}` : ''
      }`,
      rows: [
        { key: 'current', label: labels.value, value: valueTextFormatted, marks: [{ key: 'm', kind: 'arc' as const, color, d: 'M2 4H14V12H2Z' }] },
        { key: 'share', label: labels.share, value: percent.format(share), marks: [] },
        ...(activeZone ? [{ key: 'zone', label: labels.zone, value: activeZone.label, marks: [] }] : []),
        ...(hasTarget ? [{ key: 'target', label: options.targetLabel || labels.target, value: withUnit(options.target!), marks: [] }] : []),
      ],
      highlight: hasValue ? arcBand(cx, cy, outer + 4, outer + 1.5, startAngle, angleFor(clampedValue)) : '',
    },
    ...zones.map((zone, index) => ({
      title: zone.label,
      valueText: `${zone.label}: ${labels.range(withUnit(zone.from), withUnit(zone.to))}`,
      rows: [{
        key: `z-${index}`,
        label: labels.zone,
        value: labels.range(withUnit(zone.from), withUnit(zone.to)),
        marks: textures.swatch('slice', `z-${index}`, zoneStyles[index]!),
      }],
      highlight: arcBand(cx, cy, outer + 4, outer + 1.5, angleFor(zone.from), angleFor(zone.to)),
    })),
  ]

  const tableRows = [
    { key: 'value', header: labels.value, cells: [valueTextFormatted] },
    ...(hasValue ? [{ key: 'share', header: labels.share, cells: [percent.format(share)] }] : []),
    { key: 'range', header: labels.scale, cells: [labels.range(withUnit(min), withUnit(max))] },
    ...(activeZone ? [{ key: 'active-zone', header: labels.zone, cells: [activeZone.label] }] : []),
    ...(hasTarget ? [{ key: 'target', header: options.targetLabel || labels.target, cells: [withUnit(options.target!)] }] : []),
    ...zones.map((zone, index) => ({
      key: `zone-${index}`,
      header: `${labels.zone}: ${zone.label}`,
      cells: [labels.range(withUnit(zone.from), withUnit(zone.to))],
    })),
  ]

  return {
    ...shapeFrame(
      options,
      id,
      labels,
      {
        type: 'gauge',
        series: 1,
        points: 1,
        ...(hasValue ? { value: valueTextFormatted, min: withUnit(min), max: withUnit(max) } : {}),
        ...(activeZone ? { zone: activeZone.label } : {}),
      },
    ),
    width: size,
    height,
    viewBox: `0 0 ${size} ${height}`,
    patterns: textures.patterns,
    grid: [],
    axis,
    marks,
    shapeLabels,
    legend,
    imageHidden: hasValue,
    explorable: hasValue && zones.length > 0,
    meter: hasValue ? {
      value: clampedValue,
      min,
      max,
      label: options.label,
      valueText: entries[0]!.valueText,
    } : undefined,
    empty: hasValue ? undefined : labels.empty,
    table: {
      caption: options.label,
      columns: [labels.metric, labels.value],
      rows: tableRows,
    },
    csv: {
      columns: [labels.metric, options.unit ? `${labels.value} (${options.unit})` : labels.value],
      rows: [
        [labels.value, numericValue],
        ...(hasValue ? [[labels.share, share]] : []),
        [labels.scale, labels.range(format(min), format(max))],
        ...(activeZone ? [[labels.zone, activeZone.label]] : []),
        ...(hasTarget ? [[options.targetLabel || labels.target, options.target!]] : []),
        ...zones.map(zone => [`${labels.zone}: ${zone.label}`, labels.range(format(zone.from), format(zone.to))]),
      ],
    },
    count: hasValue ? entries.length : 0,
    lastIndex: hasValue ? entries.length - 1 : 0,
    point: requested => {
      if (!hasValue) return emptyShapePoint(labels.empty)
      const entry = entries[clamp(requested, 0, entries.length - 1)]!
      return {
        title: entry.title,
        valueText: entry.valueText,
        rows: entry.rows,
        highlight: entry.highlight,
        marks: [],
        left: '50%',
        top: '10%',
        side: 'center',
      }
    },
    indexAt: (x, y) => {
      if (!hasValue) return undefined
      const radius = Math.hypot(x - cx, y - cy)
      if (radius > outer + 10) return undefined
      if (radius < inner - 6 || zones.length === 0) return 0
      const rawDeg = (Math.atan2(x - cx, cy - y) / DEG)
      const matchedZone = zones.findIndex(zone => rawDeg >= angleFor(zone.from) && rawDeg <= angleFor(zone.to))
      return matchedZone >= 0 ? matchedZone + 1 : 0
    },
  }
}
