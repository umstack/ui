import { clamp, dimension, isValue, numberFormats, round, truncate } from './chart.js'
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

export interface FunnelStage {
  label: string
  value: ChartValue
  color?: ChartColor
}

export interface FunnelChartOptions extends ChartShapeOptions {
  stages: readonly FunnelStage[]
  /** Height in pixels. Defaults to `Math.max(220, stages.length * 52)`. */
  height?: number
  /** Show conversion percentages on the chart. Defaults to `true`. */
  showPercentages?: boolean
}

function trapezoidPath(cx: number, topY: number, bottomY: number, topWidth: number, bottomWidth: number): string {
  const tl = round(cx - topWidth / 2)
  const tr = round(cx + topWidth / 2)
  const br = round(cx + bottomWidth / 2)
  const bl = round(cx - bottomWidth / 2)
  return `M${tl} ${round(topY)}H${tr}L${br} ${round(bottomY)}H${bl}Z`
}

/** Process funnel chart with proportional tapering stages, textures, step conversion, and full table. */
export function funnelChartView(
  options: FunnelChartOptions,
  id: string,
  measuredWidth?: number,
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const format = numberFormats({ label: options.label, locale: options.locale, formatValue: options.formatValue }).value
  const percent = new Intl.NumberFormat(options.locale || 'en-US', { style: 'percent', maximumFractionDigits: 1 })
  const stages = options.stages ?? []
  const width = dimension(measuredWidth, 640, 180)
  const defaultHeight = Math.max(200, Math.min(480, stages.length * 54 + 24))
  const height = dimension(options.height, defaultHeight, 140)
  const showPercentages = options.showPercentages !== false

  const styles = shapeIdentities(stages.map(stage => stage.color))
  const textures = new ShapeTextures(safeShapeId(id))

  const resolved = stages.map((stage, index) => {
    const value = isValue(stage.value) ? stage.value : undefined
    const positive = Math.max(0, value ?? 0)
    return { index, label: stage.label, value, positive, style: styles[index]! }
  })
  const maxVal = Math.max(0, ...resolved.map(stage => stage.positive))
  const first = resolved[0]?.value
  const hasValues = maxVal > 0

  const padTop = 10
  const padBottom = 10
  const labelGutter = round(Math.min(180, Math.max(90, width * 0.28)))
  const valueGutter = round(Math.min(130, Math.max(76, width * 0.2)))
  const funnelLeft = labelGutter
  const funnelRight = Math.max(funnelLeft + 60, width - valueGutter)
  const maxBarWidth = funnelRight - funnelLeft
  const cx = round(funnelLeft + maxBarWidth / 2)
  const gap = stages.length > 1 ? 4 : 0
  const usableHeight = Math.max(40, height - padTop - padBottom)
  const stageHeight = stages.length > 0 ? (usableHeight - gap * (stages.length - 1)) / stages.length : usableHeight

  const entries = resolved.map((stage, index) => {
    const prev = index > 0 ? resolved[index - 1] : undefined
    const stepRatio = index === 0
      ? (stage.positive > 0 ? 1 : undefined)
      : (prev && prev.positive > 0 && stage.value !== undefined && stage.value >= 0 ? stage.positive / prev.positive : undefined)
    // The column says "of first step", so a first step without a positive value leaves it empty.
    const overallRatio = first !== undefined && first > 0 && stage.value !== undefined && stage.value >= 0
      ? stage.positive / first
      : undefined
    const topY = padTop + index * (stageHeight + gap)
    const bottomY = topY + stageHeight
    const topWidth = hasValues && stage.positive > 0 ? Math.max(12, (stage.positive / maxVal) * maxBarWidth) : 4
    const nextStage = resolved[index + 1]
    const bottomWidth = nextStage && hasValues && nextStage.positive > 0
      ? Math.max(12, (nextStage.positive / maxVal) * maxBarWidth)
      : topWidth
    const d = hasValues && stage.positive > 0 ? trapezoidPath(cx, topY, bottomY, topWidth, bottomWidth) : ''
    const marks = d ? textures.fill('stage', `stage-${index}`, stage.style, d) : []
    const keyMarks = textures.swatch('stage', `key-${index}`, stage.style)
    const valueStr = stage.value === undefined ? labels.missing : format(stage.value)
    const stepStr = stepRatio === undefined ? '–' : percent.format(stepRatio)
    const overallStr = overallRatio === undefined ? '–' : percent.format(overallRatio)
    return {
      ...stage,
      topY,
      bottomY,
      topWidth,
      bottomWidth,
      d,
      marks,
      keyMarks,
      valueStr,
      stepRatio,
      overallRatio,
      stepStr,
      overallStr,
    }
  })

  const marks: ChartShapeMark[] = entries.flatMap(entry => entry.marks)
  // Names of very thin stages would overlap; the legend and the table still have them.
  const shapeLabels: ChartShapeText[] = hasValues && stageHeight + gap >= 14
    ? entries.flatMap(entry => {
        const midY = round((entry.topY + entry.bottomY) / 2 + 4)
        const stageText = truncate(entry.label, labelGutter - 16)
        const rightText = showPercentages && entry.overallStr !== '–'
          ? `${entry.valueStr} (${entry.overallStr})`
          : entry.valueStr
        return [
          { key: `name-${entry.index}`, x: round(funnelLeft - 10), y: midY, text: stageText, anchor: 'end', role: 'stage' },
          { key: `val-${entry.index}`, x: round(funnelRight + 10), y: midY, text: truncate(rightText, Math.max(48, width - funnelRight - 14)), anchor: 'start', role: 'stage' },
        ]
      })
    : []

  return {
    ...shapeFrame(
      options,
      id,
      labels,
      {
        type: 'funnel',
        series: 1,
        points: entries.length,
        ...(hasValues && first !== undefined ? { total: format(first) } : {}),
      },
    ),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: textures.patterns,
    grid: [],
    axis: [],
    marks,
    shapeLabels,
    legend: entries.length > 0 && hasValues
      ? entries.map(entry => ({
          key: String(entry.index),
          label: entry.label,
          value: showPercentages && entry.overallStr !== '–' ? `${entry.valueStr} (${entry.overallStr})` : entry.valueStr,
          marks: entry.keyMarks,
        }))
      : [],
    empty: hasValues ? undefined : labels.empty,
    table: entries.length ? {
      caption: options.label,
      columns: [labels.stage, labels.value, labels.conversion, labels.overallShare],
      rows: entries.map(entry => ({
        key: String(entry.index),
        header: entry.label,
        cells: [entry.valueStr, entry.stepStr, entry.overallStr],
      })),
    } : undefined,
    csv: entries.length ? {
      columns: [labels.stage, labels.value, labels.conversion, labels.overallShare],
      rows: entries.map(entry => [entry.label, entry.value, entry.stepRatio, entry.overallRatio]),
    } : undefined,
    count: hasValues ? entries.length : 0,
    lastIndex: hasValues ? entries.length - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const entry = entries[clamp(requested, 0, entries.length - 1)]!
      const highlight = entry.d || trapezoidPath(cx, entry.topY, entry.bottomY, Math.max(12, maxBarWidth * 0.2), Math.max(12, maxBarWidth * 0.2))
      return {
        title: entry.label,
        valueText: [
          `${entry.label}: ${entry.valueStr}`,
          ...(entry.stepRatio === undefined ? [] : [`${labels.conversion} ${entry.stepStr}`]),
          ...(entry.overallRatio === undefined ? [] : [`${labels.overallShare} ${entry.overallStr}`]),
        ].join(', '),
        rows: [
          { key: 'value', label: labels.value, value: entry.valueStr, marks: entry.keyMarks },
          { key: 'step', label: labels.conversion, value: entry.stepStr, marks: [] },
          { key: 'overall', label: labels.overallShare, value: entry.overallStr, marks: [] },
        ],
        highlight: '',
        marks: [{ key: 'outline', kind: 'outline', color: entry.style.color, d: highlight }],
        left: `${round((cx / width) * 100)}%`,
        top: `${round((entry.topY / height) * 100)}%`,
        side: cx > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: (x, y) => {
      if (!hasValues || x < 0 || x > width || y < padTop || y > height - padBottom) return undefined
      const index = entries.findIndex(entry => y >= entry.topY && y <= entry.bottomY + gap)
      return index >= 0 ? index : undefined
    },
    move: (index, key) => {
      if (!hasValues) return undefined
      // rtl: vertical stage order, so arrows always move sequentially from top to bottom.
      switch (key) {
        case 'ArrowUp':
        case 'ArrowLeft':
          return Math.max(0, index - 1)
        case 'ArrowDown':
        case 'ArrowRight':
          return Math.min(entries.length - 1, index + 1)
        case 'Home': return 0
        case 'End': return entries.length - 1
        default: return undefined
      }
    },
  }
}
