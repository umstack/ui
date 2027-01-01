import { chartIdentities, ChartTextures, clamp, dimension, isValue, numberFormats, round, safeId, textWidth, truncate } from './chart.js'
import type { ChartColor, ChartIdentity, ChartValue } from './chart.js'
import { emptyShapePoint, ownShapeLabels, rectPath, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeCommonLabels, ChartShapeMark, ChartShapeText, ChartShapeView, ZoomableChartOptions } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'
import { labelTable } from './i18n/labels.js'

export interface SankeyNode {
  /** Name that `source` and `target` of a flow refer to. */
  id: string
  /** Text to show. Defaults to the `id`. */
  label?: string
  color?: ChartColor
}

export interface SankeyLink {
  source: string
  target: string
  value: ChartValue
}

export interface SankeyChartSummary {
  type: 'sankey'
  nodes: number
  flows: number
  /** Flows that lead back to an earlier node and are not drawn. */
  loops: number
}

export interface SankeyChartOwnLabels {
  from: string
  to: string
  note: string
  incoming: string
  outgoing: string
  /** Table cell of a flow that leads back. */
  loop: string
  /** Legend entry when some flows lead back. */
  loops: (count: number) => string
  flow: (source: string, target: string) => string
  /** Share of a flow in everything that leaves its source. */
  shareOf: (source: string) => string
  summary: (summary: SankeyChartSummary) => string
}

/** Every string of a Sankey chart. */
export type SankeyChartLabels = ChartShapeCommonLabels & SankeyChartOwnLabels

export interface SankeyChartOptions extends Omit<ZoomableChartOptions, 'labels'> {
  /** Flows from one node to another. One that leads back to an earlier node is listed in the table and not drawn. */
  links: readonly SankeyLink[]
  /** Labels, colors, and order of the nodes. Nodes that only `links` name are added after them. */
  nodes?: readonly SankeyNode[]
  /** Height in pixels, 320 by default. */
  height?: number
  labels?: Partial<SankeyChartLabels>
}

const sankeyLabels = /* @__PURE__ */ labelTable<SankeyChartOwnLabels>(i18n => {
  const loops = (count: number) => i18n.t('sankeyChart.loops', {
    one: '{count} flow leads back and is not drawn', other: '{count} flows lead back and are not drawn',
  }, { count })
  return {
    from: i18n.t('sankeyChart.from', 'From'),
    to: i18n.t('sankeyChart.to', 'To'),
    note: i18n.t('sankeyChart.note', 'Note'),
    incoming: i18n.t('sankeyChart.incoming', 'Incoming'),
    outgoing: i18n.t('sankeyChart.outgoing', 'Outgoing'),
    loop: i18n.t('sankeyChart.loop', 'Leads back, not drawn'),
    loops,
    flow: (source, target) => i18n.t('sankeyChart.flow', 'From {source} to {target}', { source, target }),
    shareOf: source => i18n.t('sankeyChart.shareOf', 'of {source}', { source }),
    summary: summary => i18n.t('sankeyChart.summary', 'Sankey chart with {nodes} and {flows}{loops}', {
      nodes: i18n.t('sankeyChart.nodes', { one: '{count} node', other: '{count} nodes' }, { count: summary.nodes }),
      flows: i18n.t('sankeyChart.flows', { one: '{count} flow', other: '{count} flows' }, { count: summary.flows }),
      loops: summary.loops > 0 ? `, ${loops(summary.loops)}` : '',
    }),
  }
})

interface Box {
  id: string
  label: string
  style: ChartIdentity
  out: Flow[]
  in: Flow[]
  column: number
  /** Larger of everything that arrives and everything that leaves, scaled like `Flow.weight`. */
  weight: number
  top: number
  height: number
  index: number
}

interface Flow {
  key: string
  source: Box
  target: Box
  value: number
  /** Value scaled by the largest one, so that sums stay finite. */
  weight: number
  loop: boolean
  from: number
  to: number
  index: number
}

const middle = (box: Box) => box.top + box.height / 2
const sum = (flows: readonly Flow[], read: (flow: Flow) => number) => flows.reduce((total, flow) => total + read(flow), 0)

/**
 * Marks the flows that lead back to a node on their own path, and returns the nodes with every source before its
 * targets. One walk over all flows, so a cycle costs no more than a chain. Without recursion: the length comes from the data.
 */
function sortNodes(boxes: readonly Box[]): Box[] {
  const open = new Set<Box>()
  const done = new Set<Box>()
  const finished: Box[] = []
  // Starting where nothing arrives keeps the direction of the data. Nodes of a pure circle come after them.
  for (const start of [...boxes.filter(box => box.in.length === 0), ...boxes]) {
    if (done.has(start)) continue
    const trail = [{ box: start, next: 0 }]
    open.add(start)
    for (let step = trail.at(-1); step; step = trail.at(-1)) {
      const flow = step.box.out[step.next++]
      if (!flow) {
        open.delete(step.box)
        done.add(step.box)
        finished.push(step.box)
        trail.pop()
      } else if (open.has(flow.target)) flow.loop = true
      else if (!done.has(flow.target)) {
        open.add(flow.target)
        trail.push({ box: flow.target, next: 0 })
      }
    }
  }
  return finished.reverse()
}

/** Moves the boxes of one column as close to their wanted places as the gap between them allows. */
function settle(column: Box[], wanted: (box: Box) => number, gap: number, height: number) {
  const places = new Map(column.map(box => [box, wanted(box)]))
  column.sort((a, b) => (places.get(a) ?? 0) - (places.get(b) ?? 0) || a.index - b.index)
  let free = 0
  for (const box of column) {
    box.top = Math.max(free, (places.get(box) ?? 0) - box.height / 2)
    free = box.top + box.height + gap
  }
  let limit = height
  for (const box of [...column].reverse()) {
    box.top = Math.max(0, Math.min(box.top, limit - box.height))
    limit = box.top - gap
  }
}

const PASSES = 6

/** Columns from the longest path, heights from the values, and an order that keeps flows short. */
function layOut(sorted: readonly Box[], height: number): Box[][] {
  for (const box of sorted) for (const { target } of box.out) target.column = Math.max(target.column, box.column + 1)
  const last = sorted.reduce((most, { column }) => Math.max(most, column), 0)
  const columns: Box[][] = Array.from({ length: last + 1 }, () => [])
  for (const box of sorted) {
    // An end stands in the last column, where its name has room.
    if (box.out.length === 0) box.column = last
    box.weight = Math.max(sum(box.in, flow => flow.weight), sum(box.out, flow => flow.weight))
    columns[box.column]?.push(box)
  }
  const most = columns.reduce((count, column) => Math.max(count, column.length), 1)
  const gap = Math.min(14, (height * 0.4) / Math.max(1, most - 1))
  const scale = columns.reduce((smallest, column) => {
    const weight = column.reduce((total, box) => total + box.weight, 0)
    return weight > 0 ? Math.min(smallest, (height - gap * (column.length - 1)) / weight) : smallest
  }, Infinity)
  for (const column of columns) {
    column.sort((a, b) => a.index - b.index)
    const used = column.reduce((total, box) => total + box.weight * scale, 0) + gap * (column.length - 1)
    let top = (height - used) / 2
    for (const box of column) {
      box.height = box.weight * scale
      box.top = top
      top += box.height + gap
    }
  }
  const towards = (flows: readonly Flow[], end: (flow: Flow) => Box, own: number) => {
    const weight = sum(flows, flow => flow.weight)
    return weight > 0 ? sum(flows, flow => flow.weight * middle(end(flow))) / weight : own
  }
  // A fixed number of passes: the result is the same on the server and in the browser, and it always ends.
  for (let pass = 0; pass < PASSES; pass++) {
    for (const column of columns.slice(1)) settle(column, box => towards(box.in, flow => flow.source, middle(box)), gap, height)
    for (const column of columns.slice(0, -1).reverse()) settle(column, box => towards(box.out, flow => flow.target, middle(box)), gap, height)
  }
  for (const box of sorted) {
    box.out.sort((a, b) => middle(a.target) - middle(b.target) || a.index - b.index)
    box.in.sort((a, b) => middle(a.source) - middle(b.source) || a.index - b.index)
    let from = box.top
    for (const flow of box.out) { flow.from = from; from += flow.weight * scale }
    let to = box.top
    for (const flow of box.in) { flow.to = to; to += flow.weight * scale }
  }
  return columns
}

/** Height of a flow's curve at a place between its ends, both from 0 to 1. */
function curveAt(place: number): number {
  let low = 0
  let high = 1
  for (let round = 0; round < 20; round++) {
    const t = (low + high) / 2
    // Both control points stand halfway between the ends.
    const x = 1.5 * (1 - t) ** 2 * t + 1.5 * (1 - t) * t ** 2 + t ** 3
    if (x < place) low = t
    else high = t
  }
  const t = (low + high) / 2
  return 3 * (1 - t) * t ** 2 + t ** 3
}

/** Flows between nodes, as wide as their values, from left to right. */
export function sankeyChartView(
  options: SankeyChartOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const labels = ownShapeLabels(options, sankeyLabels)
  const formats = numberFormats({ ...options, locale: shapeLocale(options) })
  const width = dimension(measuredWidth, 640, 180)
  const height = dimension(options.height, 320, 140)
  const links = options.links ?? []

  const given = new Map<string, SankeyNode>()
  for (const node of options.nodes ?? []) if (!given.has(node.id)) given.set(node.id, node)
  for (const { source, target } of links) {
    for (const name of [source, target]) if (!given.has(name)) given.set(name, { id: name })
  }
  const nodes = [...given.values()]
  const plain: ChartIdentity = { color: '1', shape: 0 }
  const styles = chartIdentities(nodes.map(({ color }) => color))
  const boxes = new Map(nodes.map((node, index): [string, Box] => [node.id, {
    id: node.id, label: node.label ?? node.id, style: styles[index] ?? plain,
    out: [], in: [], column: 0, weight: 0, top: 0, height: 0, index,
  }]))
  const labelOf = (name: string) => boxes.get(name)?.label ?? name

  // Zero, negative, and missing values have no width to draw. The table still lists them.
  const largest = links.reduce((most, { value }) => (isValue(value) ? Math.max(most, value) : most), 0)
  const flows = links.map(({ source, target, value }, index): Flow | undefined => {
    const from = boxes.get(source)
    const to = boxes.get(target)
    if (!from || !to || !isValue(value) || value <= 0) return undefined
    const flow: Flow = { key: String(index), source: from, target: to, value, weight: value / largest, loop: false, from: 0, to: 0, index }
    from.out.push(flow)
    to.in.push(flow)
    return flow
  })
  const sorted = sortNodes([...boxes.values()])
  for (const box of sorted) {
    box.out = box.out.filter(flow => !flow.loop)
    box.in = box.in.filter(flow => !flow.loop)
  }
  const connected = sorted.filter(box => box.out.length + box.in.length > 0)
  const hasValues = connected.length > 0
  const loops = flows.reduce((count, flow) => count + (flow && flow.loop ? 1 : 0), 0)

  const pad = 8
  const columns = hasValues ? layOut(connected, height - pad * 2) : []
  const nodeWidth = clamp((width - pad * 2) / Math.max(1, columns.length) * 0.5, 1, 14)
  const columnStep = columns.length > 1 ? (width - pad * 2 - nodeWidth) / (columns.length - 1) : 0
  const { x: originX, y: originY, scaleX, scaleY } = options.zoomable && isZoomed(zoom) ? zoom : initialZoomViewport
  const toX = (x: number) => (x / width - originX) * scaleX * width
  const toY = (y: number) => (y / height - originY) * scaleY * height
  const left = (box: Box) => pad + box.column * columnStep

  const textures = new ChartTextures(safeId(id))
  const drawnNodes = columns.flat().map(box => {
    const x = toX(left(box))
    const y = toY(pad + box.top)
    const w = nodeWidth * scaleX
    const h = Math.max(1, box.height * scaleY)
    return { kind: 'node' as const, box, x, y, w, h, d: rectPath(x, y, w, h, 2) }
  })
  const drawnFlows = columns.flat().flatMap(box => box.out).map(flow => {
    const thick = Math.max(1, (flow.weight / (flow.source.weight || 1)) * flow.source.height * scaleY)
    const x = toX(left(flow.source) + nodeWidth)
    const end = toX(left(flow.target))
    const from = toY(pad + flow.from)
    const to = toY(pad + flow.to)
    const half = round((x + end) / 2)
    const d = `M${round(x)} ${round(from)}C${half} ${round(from)} ${half} ${round(to)} ${round(end)} ${round(to)}V${round(to + thick)}C${
      half} ${round(to + thick)} ${half} ${round(from + thick)} ${round(x)} ${round(from + thick)}Z`
    return { kind: 'flow' as const, flow, x, end, from, to, thick, d }
  })

  // Names point to the middle, where the drawing has room, and neighbors that point to each other share the space.
  const shapeLabels: ChartShapeText[] = []
  const room = columns.length > 1 ? columnStep * scaleX - nodeWidth * scaleX : 0
  const pointsRight = (column: number) => column < (columns.length - 1) / 2
  let column = -1
  let lastName = -Infinity
  for (const { box, x, y, w, h } of drawnNodes) {
    if (box.column !== column) { column = box.column; lastName = -Infinity }
    const right = pointsRight(column)
    const facing = pointsRight(column + (right ? 1 : -1)) !== right
    const space = (facing ? room / 2 : room) - 12
    const baseline = clamp(y + h / 2, 0, height) + 4
    const visible = x + w > 0 && x < width && y + h > 0 && y < height
    if (!visible || space < 24 || baseline - lastName < 14) continue
    lastName = baseline
    shapeLabels.push({
      key: `name-${box.index}`,
      x: round(right ? x + w + 6 : x - 6),
      y: round(baseline),
      text: truncate(box.label, Math.min(space, textWidth(box.label))),
      anchor: right ? 'start' : 'end',
      role: 'node',
    })
  }

  const points = [...drawnNodes, ...drawnFlows]
  const nodeAt = new Map(drawnNodes.map(({ box }, index) => [box, index]))
  const flowAt = new Map(drawnFlows.map(({ flow }, index) => [flow, drawnNodes.length + index]))
  const boundsOf = (point: (typeof points)[number]) => (point.kind === 'node'
    ? { left: point.x, right: point.x + point.w, top: point.y, bottom: point.y + point.h }
    : { left: point.x, right: point.end, top: Math.min(point.from, point.to), bottom: Math.max(point.from, point.to) + point.thick })
  const keyOf = (box: Box) => textures.swatch('node', 'key', box.style)
  const valueOf = (value: ChartValue) => (isValue(value) ? formats.value(value) : labels.missing)
  // Before the patterns are read: the textures collect them while the nodes are filled.
  const marks: ChartShapeMark[] = [
    ...drawnFlows.map(({ flow, d }): ChartShapeMark => ({ key: `flow-${flow.key}`, kind: 'flow', color: flow.source.style.color, d })),
    ...drawnNodes.flatMap(({ box, d }) => textures.fill('node', `node-${box.index}`, box.style, d)),
  ]
  const tableColumns = [labels.from, labels.to, labels.value, ...(loops > 0 ? [labels.note] : [])]

  return {
    ...shapeFrame(options, id, labels, { type: 'sankey', nodes: connected.length, flows: drawnFlows.length, loops }, 'both'),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: textures.patterns,
    grid: [],
    axis: [],
    marks,
    shapeLabels,
    // The nodes carry their names. Only what the drawing leaves out needs an entry.
    legend: loops > 0
      ? [{ key: 'loops', label: labels.loops(loops), marks: [{ key: 'loop', kind: 'missing', color: 'other', d: 'M2 5H14V11H2ZM2 11L14 5' }] }]
      : [],
    empty: hasValues ? undefined : labels.empty,
    table: links.length > 0 ? {
      caption: options.label,
      columns: tableColumns,
      rows: links.map(({ source, target, value }, index) => {
        const flow = flows[index]
        return {
          key: String(index),
          header: labelOf(source),
          cells: [labelOf(target), valueOf(value), ...(loops > 0 ? [flow && flow.loop ? labels.loop : ''] : [])],
        }
      }),
    } : undefined,
    csv: links.length > 0 ? {
      columns: tableColumns,
      rows: links.map(({ source, target, value }, index) => {
        const flow = flows[index]
        return [labelOf(source), labelOf(target), isValue(value) ? value : null, ...(loops > 0 ? [flow && flow.loop ? labels.loop : ''] : [])]
      }),
    } : undefined,
    zoomArea: { left: 0, top: 0, right: width, bottom: height },
    position: index => {
      const point = points[clamp(index, 0, points.length - 1)]
      if (!point) return { x: 0.5, y: 0.5 }
      const bounds = boundsOf(point)
      return {
        x: (bounds.left + bounds.right) / 2 / width / scaleX + originX,
        y: (bounds.top + bounds.bottom) / 2 / height / scaleY + originY,
      }
    },
    isShown: index => {
      const point = points[index]
      if (!point) return false
      const bounds = boundsOf(point)
      return bounds.right > 0 && bounds.left < width && bounds.bottom > 0 && bounds.top < height
    },
    count: points.length,
    lastIndex: Math.max(0, points.length - 1),
    point: requested => {
      const point = points[clamp(requested, 0, points.length - 1)]
      if (!point) return emptyShapePoint(labels.empty)
      const bounds = boundsOf(point)
      const x = (clamp(bounds.left, 0, width) + clamp(bounds.right, 0, width)) / 2
      const place = {
        highlight: '',
        left: `${round((x / width) * 100)}%`,
        top: `${round((clamp(bounds.top, 0, height * 0.7) / height) * 100)}%`,
        side: x > width / 2 ? 'start' as const : 'end' as const,
        marks: [{ key: 'outline', kind: 'outline', color: '1', d: point.d } satisfies ChartShapeMark],
      }
      if (point.kind === 'flow') {
        const { source, target, value, weight } = point.flow
        const title = labels.flow(source.label, target.label)
        const share = formats.percent(weight / sum(source.out, flow => flow.weight))
        const shareLabel = labels.shareOf(source.label)
        return {
          ...place,
          title,
          valueText: `${title}: ${formats.value(value)}, ${share} ${shareLabel}`,
          rows: [
            { key: 'value', label: labels.value, value: formats.value(value), marks: keyOf(source) },
            { key: 'share', label: shareLabel, value: share, marks: [] },
          ],
        }
      }
      const { box } = point
      const arriving = sum(box.in, flow => flow.value)
      const leaving = sum(box.out, flow => flow.value)
      const sides = [
        ...(box.in.length > 0 ? [{ key: 'in', label: labels.incoming, value: formats.value(arriving) }] : []),
        ...(box.out.length > 0 ? [{ key: 'out', label: labels.outgoing, value: formats.value(leaving) }] : []),
      ]
      return {
        ...place,
        title: box.label,
        valueText: `${box.label}: ${sides.map(({ label, value }) => `${label} ${value}`).join(', ')}`,
        rows: sides.map((side, index) => ({ ...side, marks: index === 0 ? keyOf(box) : [] })),
      }
    },
    indexAt: (x, y) => {
      if (!hasValues || x < 0 || x > width || y < 0 || y > height) return undefined
      const node = drawnNodes.findIndex(box => x >= box.x - 2 && x <= box.x + box.w + 2 && y >= box.y - 2 && y <= box.y + box.h + 2)
      if (node >= 0) return node
      let nearest: number | undefined
      let shortest = Infinity
      drawnFlows.forEach((flow, index) => {
        if (x < flow.x || x > flow.end || flow.end <= flow.x) return
        const center = flow.from + (flow.to - flow.from) * curveAt((x - flow.x) / (flow.end - flow.x)) + flow.thick / 2
        const distance = Math.abs(y - center)
        if (distance > Math.max(4, flow.thick / 2) || distance >= shortest) return
        shortest = distance
        nearest = drawnNodes.length + index
      })
      return nearest
    },
    move: (index, key) => {
      const point = points[clamp(index, 0, points.length - 1)]
      if (!point) return undefined
      const nodeIndex = (box: Box | undefined) => (box ? nodeAt.get(box) : undefined) ?? index
      const flowIndex = (flow: Flow | undefined) => (flow ? flowAt.get(flow) : undefined) ?? index
      if (key === 'Home') return 0
      if (key === 'End') return points.length - 1
      const step = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0
      // rtl: the plot is always left to right, so arrows move the way they point.
      if (point.kind === 'flow') {
        const { source, target } = point.flow
        if (key === 'ArrowLeft') return nodeIndex(source)
        if (key === 'ArrowRight') return nodeIndex(target)
        return step ? flowIndex(source.out[source.out.indexOf(point.flow) + step]) : undefined
      }
      if (key === 'ArrowLeft') return flowIndex(point.box.in[0])
      if (key === 'ArrowRight') return flowIndex(point.box.out[0])
      const around = columns[point.box.column] ?? []
      return step ? nodeIndex(around[around.indexOf(point.box) + step]) : undefined
    },
  }
}
