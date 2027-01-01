import { chartIdentities, ChartTextures, clamp, dimension, isValue, numberFormats, ringPath, round, safeId, textWidth, truncate, TURN } from './chart.js'
import type { ChartColor, ChartIdentity, ChartValue } from './chart.js'
import { emptyShapePoint, ownShapeLabels, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeCommonLabels, ChartShapeMark, ChartShapeOptions, ChartShapeText, ChartShapeView } from './chart-shapes-base.js'
import { labelTable } from './i18n/labels.js'

export interface SunburstItem {
  label: string
  /** Value of an item without children. An item with children is the sum of them. */
  value?: ChartValue
  /** Color of an item in the inner ring. The items inside it share the color. */
  color?: ChartColor
  children?: readonly SunburstItem[]
}

export interface SunburstChartSummary {
  type: 'sunburst'
  items: number
  levels: number
  /** Formatted total; absent without values. */
  total?: string
}

export interface SunburstChartOwnLabels {
  shareOfParent: string
  /** Share of an item in the item around it. */
  shareOf: (parent: string) => string
  summary: (summary: SunburstChartSummary) => string
}

/** Every string of a sunburst chart. */
export type SunburstChartLabels = ChartShapeCommonLabels & SunburstChartOwnLabels

export interface SunburstChartOptions extends Omit<ChartShapeOptions, 'labels'> {
  /** Items of the inner ring, each with its parts in `children`. */
  items: readonly SunburstItem[]
  /** Number of rings to draw, 1 to 8. Deeper items count in the ring above and stay in the table. Defaults to 5. */
  maxDepth?: number
  /** Diameter in pixels, 320 by default. */
  size?: number
  /** Hide the total in the center. */
  hideTotal?: boolean
  labels?: Partial<SunburstChartLabels>
}

const sunburstLabels = /* @__PURE__ */ labelTable<SunburstChartOwnLabels>(i18n => ({
  shareOfParent: i18n.t('sunburstChart.shareOfParent', 'Share of parent'),
  shareOf: parent => i18n.t('sunburstChart.shareOf', 'of {parent}', { parent }),
  summary: ({ items, levels, total }) => {
    const texts = {
      items: i18n.t('chart.unitItem', { one: '{count} item', other: '{count} items' }, { count: items }),
      levels: i18n.t('sunburstChart.levels', { one: '{count} level', other: '{count} levels' }, { count: levels }),
    }
    return total === undefined
      ? i18n.t('sunburstChart.summary', 'Sunburst chart with {items} and {levels}', texts)
      : i18n.t('sunburstChart.summaryTotal', 'Sunburst chart with {items} and {levels}, total {total}', { ...texts, total })
  },
}))

interface SunburstNode {
  item: SunburstItem
  index: number
  label: string
  path: string
  depth: number
  top: number
  parent?: SunburstNode
  children: SunburstNode[]
  known: boolean
  negative: boolean
  /** Sum of the known values as given. */
  value: number
  /** Positive part, scaled by the largest value so that sums stay finite. */
  weight: number
  start: number
  end: number
}

/** All items, each before its children. Without recursion, because the depth comes from the data. */
function readTree(items: readonly SunburstItem[]): SunburstNode[] {
  const nodes: SunburstNode[] = []
  const waiting: { item: SunburstItem; parent?: SunburstNode; top: number }[] = []
  const add = (children: readonly SunburstItem[], parent?: SunburstNode) => {
    for (let index = children.length - 1; index >= 0; index--) {
      const item = children[index]
      if (item) waiting.push({ item, parent, top: parent ? parent.top : index })
    }
  }
  /** An object that contains itself would never end, so it stops where it repeats. */
  const repeats = (item: SunburstItem, parent: SunburstNode | undefined) => {
    for (let node = parent; node; node = node.parent) if (node.item === item) return true
    return false
  }
  add(items)
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    const { item, parent, top } = next
    if (repeats(item, parent)) continue
    const own = isValue(item.value) ? item.value : undefined
    const children = item.children ?? []
    const leaf = children.length === 0
    const node: SunburstNode = {
      item,
      index: nodes.length,
      label: item.label,
      path: parent ? `${parent.path} / ${item.label}` : item.label,
      depth: parent ? parent.depth + 1 : 1,
      top,
      parent,
      children: [],
      known: leaf && own !== undefined,
      negative: leaf && own !== undefined && own < 0,
      value: leaf ? own ?? 0 : 0,
      weight: leaf ? Math.max(0, own ?? 0) : 0,
      start: 0,
      end: 0,
    }
    nodes.push(node)
    if (parent) parent.children.push(node)
    add(children, node)
  }
  const largest = nodes.reduce((most, { weight }) => Math.max(most, weight), 0)
  // From the last item back, so that every item is complete before it counts in its parent.
  for (const node of [...nodes].reverse()) {
    if (largest > 0 && node.children.length === 0) node.weight /= largest
    const { parent } = node
    if (!parent || !node.known) continue
    parent.known = true
    parent.weight += node.weight
    // A negative value has no share, so it does not make the sum of its parent smaller than the ring shows.
    if (!node.negative) parent.value += node.value
  }
  return nodes
}

const NARROWEST_NAME = 26

/** A name that fits level into a part of a ring, or nothing. */
function nameIn(label: string, center: number, inner: number, outer: number, start: number, end: number): { x: number; y: number; text: string } | undefined {
  if (outer - inner < 14) return undefined
  const middle = (start + end) / 2
  const distance = (inner + outer) / 2
  const x = Math.sin(middle) * distance
  const y = -Math.cos(middle) * distance
  const whole = end - start >= TURN - 1e-9
  const fits = (width: number) => {
    const [left, right, top, bottom] = [x - width / 2, x + width / 2, y - 7, y + 7]
    // The closest place of the box to the center must lie outside the inner edge, and every corner inside the part.
    if (Math.hypot(clamp(0, left, right), clamp(0, top, bottom)) < inner + 2) return false
    return [[left, top], [right, top], [left, bottom], [right, bottom]].every(([cornerX = 0, cornerY = 0]) => {
      if (Math.hypot(cornerX, cornerY) > outer - 2) return false
      const angle = (Math.atan2(cornerX, -cornerY) - start + TURN * 2) % TURN
      return whole || angle <= end - start
    })
  }
  for (let width = Math.min(textWidth(label), outer * 2); width >= Math.min(NARROWEST_NAME, textWidth(label)); width -= 6) {
    if (fits(width)) return { x: round(center + x), y: round(center + y + 4), text: truncate(label, width) }
  }
  return undefined
}

/** Parts of a whole on several levels, one ring for each level. */
export function sunburstChartView(options: SunburstChartOptions, id: string): ChartShapeView {
  const labels = ownShapeLabels(options, sunburstLabels)
  const formats = numberFormats({ ...options, locale: shapeLocale(options) })
  const size = dimension(options.size, 320, 160)
  const center = size / 2
  const outer = center - 8
  const hole = outer * 0.32

  const nodes = readTree(options.items ?? [])
  const roots = nodes.filter(({ depth }) => depth === 1)
  const levels = nodes.reduce((most, { depth }) => Math.max(most, depth), 0)
  const limit = isValue(options.maxDepth) ? clamp(Math.round(options.maxDepth), 1, 8) : 5
  const rings = clamp(levels, 1, limit)
  const thickness = (outer - hole) / rings
  const weight = roots.reduce((sum, node) => sum + node.weight, 0)
  const total = roots.reduce((sum, node) => sum + (node.negative ? 0 : node.value), 0)
  const hasValues = weight > 0

  const spread = (children: readonly SunburstNode[], from: number, to: number, sum: number) => {
    let angle = from
    for (const node of children) {
      node.start = angle
      angle += sum > 0 ? (node.weight / sum) * (to - from) : 0
      node.end = Math.min(angle, to)
    }
  }
  spread(roots, 0, TURN, weight)
  for (const node of nodes) spread(node.children, node.start, node.end, node.weight)

  const plain: ChartIdentity = { color: '1', shape: 0 }
  const styles = chartIdentities((options.items ?? []).map(item => item.color))
  const styleOf = (node: SunburstNode) => styles[node.top] ?? plain
  const textures = new ChartTextures(safeId(id))
  const ringOf = ({ depth }: SunburstNode) => ({ inner: hole + (depth - 1) * thickness, outer: hole + depth * thickness })
  const shape = (node: SunburstNode, inner: number, edge: number) =>
    ringPath(center, edge, inner, node.start, node.end - node.start >= TURN - 1e-9 ? node.start + TURN : node.end)
  // Outer rings are lighter, so that the levels of one color can be told apart.
  const levelOf = ({ depth }: SunburstNode) => (depth === 1 ? undefined : Math.max(1, 7 - depth) as ChartShapeMark['level'])
  const swatch = (node: SunburstNode): ChartShapeMark[] =>
    textures.swatch('slice', 'key', styleOf(node)).map(mark => ({ ...mark, level: mark.kind === 'slice' ? levelOf(node) : undefined }))

  const drawn = nodes.filter(node => node.weight > 0 && node.depth <= rings)
  const marks: ChartShapeMark[] = []
  const shapeLabels: ChartShapeText[] = []
  for (const node of drawn) {
    const ring = ringOf(node)
    // Nobody can see a part thinner than a quarter of a pixel. It can still be read.
    if ((node.end - node.start) * ring.outer < 0.25) continue
    const d = shape(node, ring.inner + 0.75, ring.outer - 0.75)
    for (const mark of textures.fill('slice', `slice-${node.index}`, styleOf(node), d)) {
      marks.push(mark.kind === 'slice' ? { ...mark, level: levelOf(node) } : mark)
    }
    const name = nameIn(node.label, center, ring.inner, ring.outer, node.start, node.end)
    if (name) shapeLabels.push({ key: `name-${node.index}`, ...name, anchor: 'middle', role: 'tile' })
  }

  // A negative or missing value has no share of the whole; zero has an empty one.
  const shareOf = (node: SunburstNode) => (!node.known || node.negative || !hasValues ? undefined : node.weight / weight)
  const shareOfParent = (node: SunburstNode) =>
    (!node.parent || !node.known || node.negative || node.parent.weight <= 0 ? undefined : node.weight / node.parent.weight)
  const percent = (share: number | undefined) => (share === undefined ? '–' : formats.percent(share))
  const valueOf = (node: SunburstNode) => (node.known ? formats.value(node.value) : labels.missing)
  const columns = [labels.item, labels.value, labels.share, ...(levels > 1 ? [labels.shareOfParent] : [])]

  const places = new Map(drawn.map((node, index) => [node, index]))
  const byRing = new Map<number, SunburstNode[]>()
  for (const node of drawn) {
    const ring = byRing.get(node.depth)
    if (ring) ring.push(node)
    else byRing.set(node.depth, [node])
  }

  return {
    ...shapeFrame(options, id, labels, {
      type: 'sunburst', items: nodes.length, levels, ...(hasValues && { total: formats.value(total) }),
    }),
    width: size,
    height: size,
    viewBox: `0 0 ${size} ${size}`,
    patterns: textures.patterns,
    grid: [],
    axis: [],
    marks,
    shapeLabels,
    legend: hasValues
      ? roots.map(node => ({ key: String(node.index), label: node.label, value: valueOf(node), marks: swatch(node) }))
      : [],
    center: hasValues && options.hideTotal !== true ? { label: labels.total, value: formats.value(total) } : undefined,
    empty: hasValues ? undefined : labels.empty,
    table: nodes.length > 0 ? {
      caption: options.label,
      columns,
      rows: nodes.map(node => ({
        key: String(node.index),
        header: node.path,
        cells: [valueOf(node), percent(shareOf(node)), ...(levels > 1 ? [percent(shareOfParent(node))] : [])],
      })),
    } : undefined,
    csv: nodes.length > 0 ? {
      columns,
      rows: nodes.map(node => [
        node.path, node.known ? node.value : null, shareOf(node) ?? null, ...(levels > 1 ? [shareOfParent(node) ?? null] : []),
      ]),
    } : undefined,
    count: drawn.length,
    lastIndex: Math.max(0, drawn.length - 1),
    point: requested => {
      const node = drawn[clamp(requested, 0, drawn.length - 1)]
      if (!node) return emptyShapePoint(labels.empty)
      const { parent } = node
      const ring = ringOf(node)
      const middle = (node.start + node.end) / 2
      const x = center + Math.sin(middle) * (ring.inner + ring.outer) / 2
      const y = center - Math.cos(middle) * (ring.inner + ring.outer) / 2
      const value = valueOf(node)
      const share = percent(shareOf(node))
      const inParent = parent ? { text: percent(shareOfParent(node)), label: labels.shareOf(parent.label) } : undefined
      return {
        title: node.label,
        valueText: `${node.path}: ${value}, ${share}${inParent ? `, ${inParent.text} ${inParent.label}` : ''}`,
        rows: [
          { key: 'value', label: labels.value, value, marks: swatch(node) },
          { key: 'share', label: labels.share, value: share, marks: [] },
          ...(inParent ? [{ key: 'parent', label: inParent.label, value: inParent.text, marks: [] }] : []),
        ],
        highlight: '',
        marks: [{ key: 'outline', kind: 'outline', color: styleOf(node).color, d: shape(node, ring.inner, ring.outer) }],
        left: `${round((x / size) * 100)}%`,
        top: `${round((Math.min(y, size * 0.7) / size) * 100)}%`,
        side: x > center ? 'start' : 'end',
      }
    },
    indexAt: (x, y) => {
      const distance = Math.hypot(x - center, y - center)
      if (!hasValues || distance > outer + 6) return undefined
      // The total stands in the center, so the part being read stays.
      if (distance < hole) return null
      const depth = Math.min(rings, Math.floor((distance - hole) / thickness) + 1)
      const angle = (Math.atan2(x - center, center - y) + TURN) % TURN
      const node = (byRing.get(depth) ?? []).find(({ start, end }) => angle >= start && angle < end)
      return node ? places.get(node) : undefined
    },
    move: (index, key, toEdge) => {
      const node = drawn[clamp(index, 0, drawn.length - 1)]
      if (!node) return undefined
      const ring = byRing.get(node.depth) ?? [node]
      const to = (target: SunburstNode | undefined) => (target ? places.get(target) : undefined) ?? index
      switch (key) {
        // rtl: the ring runs clockwise in every language.
        case 'ArrowRight': return to(ring[ring.indexOf(node) + 1])
        case 'ArrowLeft': return to(ring[ring.indexOf(node) - 1])
        case 'ArrowUp': return to(node.parent)
        case 'ArrowDown': return to(node.children.find(child => places.has(child)))
        case 'Home': return toEdge ? 0 : to(ring[0])
        case 'End': return toEdge ? drawn.length - 1 : to(ring.at(-1))
        default: return undefined
      }
    },
  }
}
