import { chartIdentities, ChartTextures, clamp, dimension, isValue, numberFormats, round, safeId, truncate } from './chart.js'
import type { ChartColor, ChartIdentity, ChartValue } from './chart.js'
import { emptyShapePoint, rectPath, resolveShapeLabels, shapeFrame, shapeLocale } from './chart-shapes-base.js'
import type { ChartShapeMark, ChartShapeText, ChartShapeView, ZoomableChartOptions } from './chart-shapes-base.js'
import { initialZoomViewport, isZoomed } from './chart-zoom.js'
import type { ChartZoomViewport } from './chart-zoom.js'

export interface TreemapItem {
  label: string
  value?: ChartValue
  /** Optional group name for shared texture/color identity. */
  group?: string
  color?: ChartColor
  /** Optional nested leaf items; parent label becomes their group. */
  children?: readonly TreemapItem[]
}

export interface TreemapOptions extends ZoomableChartOptions {
  items: readonly TreemapItem[]
  /** Height in pixels, 320 by default. */
  height?: number
}

export interface TreemapLeaf {
  key: string
  label: string
  group?: string
  value: number | undefined
  positive: number
  color?: ChartColor
}

export interface TreemapRect {
  leaf: TreemapLeaf
  x: number
  y: number
  width: number
  height: number
  share: number
}

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

function worstAspectRatio(areas: readonly number[], shortSide: number): number {
  if (areas.length === 0 || shortSide <= 0) return Infinity
  const sum = areas.reduce((acc, v) => acc + v, 0)
  if (sum <= 0) return Infinity
  let minArea = Infinity
  let maxArea = -Infinity
  for (const area of areas) {
    if (area < minArea) minArea = area
    if (area > maxArea) maxArea = area
  }
  const s2 = shortSide * shortSide
  const sum2 = sum * sum
  return Math.max((s2 * maxArea) / sum2, sum2 / (s2 * Math.max(minArea, Number.EPSILON)))
}

/**
 * Bruls–Huizing–van Wijk squarified treemap layout.
 * Produces non-overlapping, area-proportional rectangles with near-square aspect ratios.
 */
export function squarifyTreemap(leaves: readonly TreemapLeaf[], bounds: Bounds): TreemapRect[] {
  const positiveLeaves = leaves.filter(leaf => leaf.positive > 0).sort((a, b) => b.positive - a.positive)
  const total = positiveLeaves.reduce((sum, leaf) => sum + leaf.positive, 0)
  if (positiveLeaves.length === 0 || total <= 0 || bounds.width <= 0 || bounds.height <= 0) return []

  const totalArea = bounds.width * bounds.height
  const items = positiveLeaves.map(leaf => ({ leaf, area: (leaf.positive / total) * totalArea, share: leaf.positive / total }))
  const result: TreemapRect[] = []
  let rect: Bounds = { ...bounds }
  let index = 0

  while (index < items.length) {
    const horizontal = rect.width >= rect.height
    const shortSide = Math.max(Number.EPSILON, horizontal ? rect.height : rect.width)
    const row: typeof items = [items[index]!]
    let rowAreas = [items[index]!.area]
    index++

    while (index < items.length) {
      const candidate = items[index]!
      const nextAreas = [...rowAreas, candidate.area]
      if (worstAspectRatio(nextAreas, shortSide) <= worstAspectRatio(rowAreas, shortSide)) {
        row.push(candidate)
        rowAreas = nextAreas
        index++
      } else {
        break
      }
    }

    const rowArea = rowAreas.reduce((sum, a) => sum + a, 0)
    const thickness = rowArea / shortSide
    let offset = 0

    for (const entry of row) {
      const length = thickness > 0 ? entry.area / thickness : 0
      if (horizontal) {
        result.push({
          leaf: entry.leaf,
          x: rect.x,
          y: rect.y + offset,
          width: thickness,
          height: length,
          share: entry.share,
        })
      } else {
        result.push({
          leaf: entry.leaf,
          x: rect.x + offset,
          y: rect.y,
          width: length,
          height: thickness,
          share: entry.share,
        })
      }
      offset += length
    }

    if (horizontal) {
      rect = { x: rect.x + thickness, y: rect.y, width: Math.max(0, rect.width - thickness), height: rect.height }
    } else {
      rect = { x: rect.x, y: rect.y + thickness, width: rect.width, height: Math.max(0, rect.height - thickness) }
    }
  }

  return result
}

function flattenItems(items: readonly TreemapItem[]): TreemapLeaf[] {
  const leaves: TreemapLeaf[] = []
  items.forEach((item, index) => {
    if (item.children && item.children.length > 0) {
      item.children.forEach((child, childIndex) => {
        const value = isValue(child.value) ? child.value : undefined
        leaves.push({
          key: `${index}-${childIndex}`,
          label: child.label,
          group: child.group ?? item.label,
          value,
          positive: Math.max(0, value ?? 0),
          color: child.color ?? item.color,
        })
      })
    } else {
      const value = isValue(item.value) ? item.value : undefined
      leaves.push({
        key: String(index),
        label: item.label,
        group: item.group,
        value,
        positive: Math.max(0, value ?? 0),
        color: item.color,
      })
    }
  })
  return leaves
}

/** Proportional squarified treemap with group textures, in-tile labels, 2D keyboard navigation, and zoom/export. */
export function treemapView(
  options: TreemapOptions,
  id: string,
  measuredWidth?: number,
  zoom: ChartZoomViewport = initialZoomViewport,
): ChartShapeView {
  const labels = resolveShapeLabels(options)
  const format = numberFormats({ ...options, locale: shapeLocale(options) }).value
  const percent = new Intl.NumberFormat(shapeLocale(options), { style: 'percent', maximumFractionDigits: 1 })
  const width = dimension(measuredWidth, 640, 160)
  const height = dimension(options.height, 320, 140)

  const leaves = flattenItems(options.items ?? [])
  const hasGroups = leaves.some(leaf => leaf.group !== undefined)
  const groupKeys: string[] = []
  const groupColors = new Map<string, ChartColor | undefined>()
  for (const leaf of leaves) {
    const key = hasGroups ? (leaf.group ?? leaf.label) : leaf.key
    if (!groupColors.has(key)) {
      groupKeys.push(key)
      groupColors.set(key, leaf.color)
    }
  }
  const styles = chartIdentities(groupKeys.map(key => groupColors.get(key)))
  const styleByKey = new Map<string, ChartIdentity>(groupKeys.map((key, index) => [key, styles[index]!]))
  const textures = new ChartTextures(safeId(id))

  const pad = 4
  const bounds = { x: pad, y: pad, width: width - pad * 2, height: height - pad * 2 }
  const total = leaves.reduce((sum, leaf) => sum + leaf.positive, 0)
  const groupOf = (leaf: TreemapLeaf) => leaf.group ?? leaf.label
  const byGroup = new Map<string, TreemapLeaf[]>(groupKeys.map(key => [key, []]))
  if (hasGroups) for (const leaf of leaves) byGroup.get(groupOf(leaf))!.push(leaf)
  // Groups are laid out first and their parts inside them, so that a group stays in one piece.
  const tiles = hasGroups
    ? squarifyTreemap(groupKeys.map(key => {
        const sum = byGroup.get(key)!.reduce((value, leaf) => value + leaf.positive, 0)
        return { key, label: key, value: sum, positive: sum }
      }), bounds).flatMap(({ leaf, ...area }) => squarifyTreemap(byGroup.get(leaf.key)!, area))
        .map(tile => ({ ...tile, share: tile.leaf.positive / total }))
    : squarifyTreemap(leaves, bounds)
  const { x: originX, y: originY, scaleX, scaleY } = options.zoomable && isZoomed(zoom) ? zoom : initialZoomViewport
  const hasValues = tiles.length > 0

  // A negative or missing value has no share of the whole; zero has an empty one.
  const shareOf = (leaf: TreemapLeaf) => (leaf.value === undefined || leaf.value < 0 || total <= 0 ? undefined : leaf.positive / total)

  const marks: ChartShapeMark[] = []
  const shapeLabels: ChartShapeText[] = []
  const resolvedTiles = tiles.map((tile, index) => {
    const styleKey = hasGroups ? groupOf(tile.leaf) : tile.leaf.key
    const style = styleByKey.get(styleKey) ?? { color: '1', shape: 0 }
    // Zoom enlarges the tiles and not the letters, so small tiles get room for their names.
    const tileWidth = tile.width * scaleX
    const tileHeight = tile.height * scaleY
    const gap = tileWidth > 10 && tileHeight > 10 ? 1.5 : 0.5
    const x = round(tile.x * scaleX - originX * scaleX * width + gap)
    const y = round(tile.y * scaleY - originY * scaleY * height + gap)
    const w = round(Math.max(1, tileWidth - gap * 2))
    const h = round(Math.max(1, tileHeight - gap * 2))
    const d = rectPath(x, y, w, h, Math.min(4, w / 4, h / 4))
    // The part inside the drawing: names and the readout belong there.
    const left = clamp(x, 0, width)
    const top = clamp(y, 0, height)
    const shownWidth = clamp(x + w, 0, width) - left
    const shownHeight = clamp(y + h, 0, height) - top
    if (shownWidth > 0 && shownHeight > 0) marks.push(...textures.fill('tile', `tile-${index}`, style, d))

    const valueStr = format(tile.leaf.positive)
    const shareStr = percent.format(tile.share)
    if (shownWidth >= 52 && shownHeight >= 26) {
      shapeLabels.push({
        key: `label-${index}`,
        x: round(left + 8),
        y: round(top + 18),
        text: truncate(tile.leaf.label, shownWidth - 16),
        anchor: 'start',
        role: 'tile',
      })
      if (shownHeight >= 42) {
        shapeLabels.push({
          key: `sub-${index}`,
          x: round(left + 8),
          y: round(top + 34),
          text: truncate(`${valueStr} (${shareStr})`, shownWidth - 16),
          anchor: 'start',
          role: 'tile-sub',
        })
      }
    }
    return {
      ...tile,
      shown: shownWidth > 0 && shownHeight > 0,
      x,
      y,
      w,
      h,
      top,
      center: left + shownWidth / 2,
      cx: x + w / 2,
      cy: y + h / 2,
      d,
      style,
      valueStr,
      shareStr,
      keyMarks: textures.swatch('tile', `tile-key-${index}`, style),
    }
  })

  const legend = hasValues
    ? (hasGroups
        ? groupKeys.map((groupName, index) => {
            const groupTotal = byGroup.get(groupName)!.reduce((sum, l) => sum + l.positive, 0)
            return {
              key: `group-${index}`,
              label: groupName,
              value: format(groupTotal),
              marks: textures.swatch('tile', `legend-${index}`, styles[index]!),
            }
          })
        : resolvedTiles.slice(0, 12).map((tile, index) => ({
            key: `item-${index}`,
            label: tile.leaf.label,
            value: tile.valueStr,
            marks: tile.keyMarks,
          })))
    : []

  return {
    ...shapeFrame(
      options,
      id,
      labels,
      {
        type: 'treemap',
        series: hasGroups ? groupKeys.length : 1,
        points: leaves.length,
        ...(hasValues ? { total: format(total) } : {}),
      },
      'both',
    ),
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    patterns: textures.patterns,
    grid: [],
    axis: [],
    marks,
    shapeLabels,
    legend,
    empty: hasValues ? undefined : labels.empty,
    table: leaves.length ? {
      caption: options.label,
      columns: hasGroups
        ? [labels.item, labels.group, labels.value, labels.share]
        : [labels.item, labels.value, labels.share],
      rows: leaves.map(leaf => {
        const valueStr = leaf.value === undefined ? labels.missing : format(leaf.value)
        const share = shareOf(leaf)
        const shareStr = share === undefined ? '–' : percent.format(share)
        return {
          key: leaf.key,
          header: leaf.label,
          cells: hasGroups ? [leaf.group ?? '–', valueStr, shareStr] : [valueStr, shareStr],
        }
      }),
    } : undefined,
    csv: leaves.length ? {
      columns: hasGroups ? [labels.item, labels.group, labels.value, labels.share] : [labels.item, labels.value, labels.share],
      rows: leaves.map(leaf => [leaf.label, ...(hasGroups ? [leaf.group] : []), leaf.value ?? null, shareOf(leaf) ?? null]),
    } : undefined,
    zoomArea: { left: 0, top: 0, right: width, bottom: height },
    position: index => {
      const tile = tiles[clamp(index, 0, tiles.length - 1)]
      return tile ? { x: (tile.x + tile.width / 2) / width, y: (tile.y + tile.height / 2) / height } : { x: 0.5, y: 0.5 }
    },
    isShown: index => resolvedTiles[index]?.shown ?? false,
    count: hasValues ? resolvedTiles.length : 0,
    lastIndex: hasValues ? resolvedTiles.length - 1 : 0,
    point: requested => {
      if (!hasValues) return emptyShapePoint(labels.empty)
      const tile = resolvedTiles[clamp(requested, 0, resolvedTiles.length - 1)]!
      return {
        title: tile.leaf.label,
        valueText: `${tile.leaf.label}${tile.leaf.group ? ` (${tile.leaf.group})` : ''}: ${tile.valueStr}, ${tile.shareStr}`,
        rows: [
          ...(tile.leaf.group ? [{ key: 'group', label: labels.group, value: tile.leaf.group, marks: tile.keyMarks }] : []),
          { key: 'value', label: labels.value, value: tile.valueStr, marks: tile.leaf.group ? [] : tile.keyMarks },
          { key: 'share', label: labels.share, value: tile.shareStr, marks: [] },
        ],
        highlight: '',
        marks: [{ key: 'outline', kind: 'outline', color: tile.style.color, d: tile.d }],
        left: `${round((tile.center / width) * 100)}%`,
        top: `${round((clamp(tile.top, 0, height - 48) / height) * 100)}%`,
        side: tile.center > width / 2 ? 'start' : 'end',
      }
    },
    indexAt: (x, y) => {
      if (!hasValues) return undefined
      const index = resolvedTiles.findIndex(tile => x >= tile.x && x <= tile.x + tile.w && y >= tile.y && y <= tile.y + tile.h)
      return index >= 0 ? index : undefined
    },
    move: (index, key) => {
      if (!hasValues) return undefined
      const current = resolvedTiles[clamp(index, 0, resolvedTiles.length - 1)]!
      if (key === 'Home') return 0
      if (key === 'End') return resolvedTiles.length - 1
      // rtl: the plot is always left to right, so arrows move spatially in the direction they point.
      const dir = key === 'ArrowLeft' ? [-1, 0]
        : key === 'ArrowRight' ? [1, 0]
          : key === 'ArrowUp' ? [0, -1]
            : key === 'ArrowDown' ? [0, 1]
              : undefined
      if (!dir) return undefined
      const [dx, dy] = dir
      let best = index
      let bestScore = Infinity
      resolvedTiles.forEach((candidate, candidateIndex) => {
        if (candidateIndex === index) return
        const vx = candidate.cx - current.cx
        const vy = candidate.cy - current.cy
        const forward = vx * dx! + vy * dy!
        if (forward <= 1) return
        const lateral = Math.abs(vx * dy! - vy * dx!)
        const score = forward + lateral * 2
        if (score < bestScore) {
          bestScore = score
          best = candidateIndex
        }
      })
      return best
    },
  }
}
