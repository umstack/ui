import { cssLength } from './layout.js'

export interface MasonryOptions {
  /** Fixed column count. Ignored when minItemWidth is set. Defaults to 3. */
  columns?: number
  /** Fit as many columns as the container allows, each at least this wide. */
  minItemWidth?: number | string
  /** Gap between cards in pixels or any CSS length. Defaults to 1rem. */
  gap?: number | string
  /** Row track granularity in pixels for uneven-height spanning. Defaults to 1. */
  rowUnit?: number
}

export interface MasonryPlacement {
  index: number
  column: number
  top: number
  height: number
  span: number
}

export function masonryStyle({ columns, minItemWidth, gap }: MasonryOptions): Record<
  '--masonry-columns' | '--masonry-min' | '--masonry-gap',
  string | undefined
> {
  const count = columns !== undefined && Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : undefined
  return {
    '--masonry-columns': count === undefined ? undefined : String(count),
    '--masonry-min': cssLength(minItemWidth),
    '--masonry-gap': cssLength(gap),
  }
}

/** Computes how many columns fit in `containerWidth` given fixed or min-width rules. */
export function calculateMasonryColumns(
  containerWidth: number,
  options: { columns?: number; minItemWidth?: number; gap?: number } = {},
): number {
  const safeGap = options.gap !== undefined && Number.isFinite(options.gap) ? Math.max(0, options.gap) : 16
  if (options.minItemWidth !== undefined && Number.isFinite(options.minItemWidth) && options.minItemWidth > 0) {
    const safeWidth = Number.isFinite(containerWidth) ? Math.max(0, containerWidth) : 0
    if (safeWidth <= 0) return 1
    return Math.max(1, Math.floor((safeWidth + safeGap) / (options.minItemWidth + safeGap)))
  }
  if (options.columns !== undefined && Number.isFinite(options.columns)) {
    return Math.max(1, Math.floor(options.columns))
  }
  return 3
}

/** Computes the CSS Grid `grid-row-end: span N` value for one card. */
export function calculateMasonryRowSpan(contentHeight: number, gap: number, rowUnit = 1): number {
  const safeHeight = Number.isFinite(contentHeight) ? Math.max(0, contentHeight) : 0
  const safeGap = Number.isFinite(gap) ? Math.max(0, gap) : 0
  const unit = Number.isFinite(rowUnit) && rowUnit > 0 ? rowUnit : 1
  if (safeHeight <= 0) return 1
  return Math.max(1, Math.ceil((safeHeight + safeGap) / unit))
}

export function calculateMasonrySpans(heights: readonly number[], gap: number, rowUnit = 1): number[] {
  return heights.map(height => calculateMasonryRowSpan(height, gap, rowUnit))
}

/**
 * Pure simulation of reading-order masonry packing: iterates items strictly in
 * DOM / Tab order (0..n-1) and places each card into the first shortest column.
 */
export function planMasonryPlacements(
  heights: readonly number[],
  columns: number,
  gap = 16,
  rowUnit = 1,
): MasonryPlacement[] {
  const colCount = Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 1
  const safeGap = Number.isFinite(gap) ? Math.max(0, gap) : 0
  const columnHeights = new Array<number>(colCount).fill(0)
  const placements: MasonryPlacement[] = []

  for (let index = 0; index < heights.length; index++) {
    const height = Number.isFinite(heights[index]) ? Math.max(0, heights[index]!) : 0
    let targetCol = 0
    for (let c = 1; c < colCount; c++) {
      if (columnHeights[c]! < columnHeights[targetCol]!) targetCol = c
    }
    const top = columnHeights[targetCol]!
    const span = calculateMasonryRowSpan(height, safeGap, rowUnit)
    placements.push({ index, column: targetCol, top, height, span })
    columnHeights[targetCol] = top + height + safeGap
  }
  return placements
}

export class MasonryController {
  private root: HTMLElement | undefined
  private resizeObserver: ResizeObserver | undefined
  private mutationObserver: MutationObserver | undefined
  private readonly observed = new Set<Element>()
  private readonly getRowUnit: () => number

  constructor(getRowUnit: () => number = () => 1) {
    this.getRowUnit = getRowUnit
  }

  connect(root: HTMLElement) {
    this.disconnect()
    this.root = root
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.layout())
      this.resizeObserver.observe(root)
    }
    if (typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(() => this.observeChildren())
      this.mutationObserver.observe(root, { childList: true })
    }
    this.observeChildren()
  }

  disconnect() {
    this.resizeObserver?.disconnect()
    this.resizeObserver = undefined
    this.mutationObserver?.disconnect()
    this.mutationObserver = undefined
    this.observed.clear()
    if (this.root) {
      delete this.root.dataset.masonryReady
      for (const child of Array.from(this.root.children)) {
        if (child instanceof HTMLElement) child.style.removeProperty('grid-row-end')
      }
    }
    this.root = undefined
  }

  observeChildren() {
    const root = this.root
    if (!root) return
    const current = new Set<Element>(Array.from(root.children))
    for (const el of this.observed) {
      if (!current.has(el)) {
        this.resizeObserver?.unobserve(el)
        this.observed.delete(el)
      }
    }
    for (const el of current) {
      if (!this.observed.has(el)) {
        this.resizeObserver?.observe(el)
        this.observed.add(el)
      }
    }
    this.layout()
  }

  layout() {
    const root = this.root
    if (!root) return
    const children = Array.from(root.children).filter((el): el is HTMLElement => el instanceof HTMLElement)
    if (children.length === 0) {
      delete root.dataset.masonryReady
      return
    }
    const style = getComputedStyle(root)
    const parsedGap = Number.parseFloat(style.columnGap || style.gap || '16')
    const gap = Number.isFinite(parsedGap) ? parsedGap : 16
    const unit = Math.max(1, this.getRowUnit())

    const heights = children.map(child => child.getBoundingClientRect().height || child.offsetHeight)
    const hasMeasuredHeight = heights.some(h => h > 0)
    if (!hasMeasuredHeight) {
      delete root.dataset.masonryReady
      return
    }
    root.dataset.masonryReady = ''
    root.style.setProperty('--masonry-row-unit', `${unit}px`)
    const spans = calculateMasonrySpans(heights, gap, unit)
    for (let i = 0; i < children.length; i++) {
      children[i]!.style.gridRowEnd = `span ${spans[i]}`
    }
  }
}
