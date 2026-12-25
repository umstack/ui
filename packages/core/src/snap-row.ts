import { inlineArrowStep, isRtl } from './direction.js'
import { cssLength } from './layout.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'

export type SnapRowAlign = 'start' | 'center' | 'end'

export interface SnapRowLabels {
  /** Accessible name for the scrollable row region. */
  label: string
  /** Previous button label. */
  previous: string
  /** Next button label. */
  next: string
  /** Visible and announced position template. `{current}` and `{total}` are replaced. */
  position: string
  /** Dot marker button label template. `{index}` and `{total}` are replaced. */
  item: string
}

export interface SnapRowOptions {
  /** Accessible name for the snap row region. Defaults to "Card row". */
  label?: string
  /** Card inline size (pixels or CSS length). Leave undefined for natural child widths. */
  itemWidth?: number | string
  /** Gap between cards in pixels or any CSS length. Defaults to 1rem. */
  gap?: number | string
  /** Snap alignment for each card. Defaults to "start". */
  snapAlign?: SnapRowAlign
  /** Controlled active card index (0-based). */
  index?: number
  /** Initial active card index when uncontrolled. Defaults to 0. */
  defaultIndex?: number
  /** Hide the previous/next buttons when keyboard + swipe alone are wanted. */
  hideControls?: boolean
  /** Override UI labels for localisation. */
  labels?: Partial<SnapRowLabels>
  /** Called when the active snapped card index changes. */
  onIndexChange?: (index: number) => void
}

const DEFAULT_SNAP_ROW_LABELS: SnapRowLabels = {
  label: 'Card row',
  previous: 'Previous card',
  next: 'Next card',
  position: '{current} / {total}',
  item: 'Go to card {index} of {total}',
}

export function snapRowLabels(labels?: Partial<SnapRowLabels>, label?: string): SnapRowLabels {
  return {
    label: label ?? labels?.label ?? DEFAULT_SNAP_ROW_LABELS.label,
    previous: labels?.previous ?? DEFAULT_SNAP_ROW_LABELS.previous,
    next: labels?.next ?? DEFAULT_SNAP_ROW_LABELS.next,
    position: labels?.position ?? DEFAULT_SNAP_ROW_LABELS.position,
    item: labels?.item ?? DEFAULT_SNAP_ROW_LABELS.item,
  }
}

export function snapRowStyle({ itemWidth, gap }: { itemWidth?: number | string; gap?: number | string }): Record<
  '--snap-item-width' | '--snap-gap',
  string | undefined
> {
  return {
    '--snap-item-width': cssLength(itemWidth),
    '--snap-gap': cssLength(gap),
  }
}

export function clampSnapIndex(index: number, total: number): number {
  if (total <= 0) return 0
  if (!Number.isFinite(index)) return 0
  return Math.max(0, Math.min(total - 1, Math.floor(index)))
}

/** Finds the nearest snapped card index for a scroll offset (supports negative RTL scrollLeft). */
export function snapRowIndexFromScroll(scrollOffset: number, offsets: readonly number[]): number {
  if (offsets.length === 0) return 0
  const pos = Number.isFinite(scrollOffset) ? Math.abs(scrollOffset) : 0
  let bestIndex = 0
  let bestDistance = Math.abs((offsets[0] ?? 0) - pos)
  for (let i = 1; i < offsets.length; i++) {
    const dist = Math.abs(offsets[i]! - pos)
    if (dist < bestDistance) {
      bestDistance = dist
      bestIndex = i
    }
  }
  return bestIndex
}

/** Resolves keyboard navigation target index for Arrow keys (RTL-aware), Home, End, PageUp, PageDown. */
export function snapRowStepTarget(current: number, total: number, key: string, direction: Element | boolean): number | undefined {
  if (total <= 0) return undefined
  const safe = clampSnapIndex(current, total)
  if (key === 'Home') return 0
  if (key === 'End') return total - 1
  if (key === 'PageUp') return clampSnapIndex(safe - 1, total)
  if (key === 'PageDown') return clampSnapIndex(safe + 1, total)
  const step = typeof direction === 'boolean'
    ? (key === 'ArrowLeft' || key === 'ArrowRight' ? ((key === 'ArrowLeft') === direction ? 1 : -1) : undefined)
    : inlineArrowStep(key, direction)
  if (step === undefined) return undefined
  return clampSnapIndex(safe + step, total)
}

export function snapRowPositionText(index: number, total: number, template = '{current} / {total}'): string {
  if (total <= 0) return template.replaceAll('{current}', '0').replaceAll('{total}', '0')
  const current = clampSnapIndex(index, total) + 1
  return template.replaceAll('{current}', String(current)).replaceAll('{total}', String(total))
}

export function snapRowItemLabel(index: number, total: number, template = 'Go to card {index} of {total}'): string {
  return template.replaceAll('{index}', String(index + 1)).replaceAll('{total}', String(total))
}

export interface SnapRowControllerOptions {
  getOptions: () => SnapRowOptions
  onUpdate: (state: { index: number; total: number }) => void
}

export class SnapRowController {
  private track: HTMLElement | undefined
  private mutationObserver: MutationObserver | undefined
  private activeIndex: number
  private total = 0
  private readonly options: SnapRowControllerOptions
  private readonly handleScroll: () => void
  private readonly handleKeyDown: (event: KeyboardEvent) => void

  constructor(options: SnapRowControllerOptions) {
    this.options = options
    const init = options.getOptions()
    this.activeIndex = init.index ?? init.defaultIndex ?? 0
    this.handleScroll = () => this.syncFromScroll()
    this.handleKeyDown = (event: KeyboardEvent) => this.onKeyDown(event)
  }

  get state() {
    return { index: this.activeIndex, total: this.total }
  }

  connect(track: HTMLElement) {
    this.disconnect()
    this.track = track
    track.addEventListener('scroll', this.handleScroll, { passive: true })
    track.addEventListener('keydown', this.handleKeyDown)
    if (typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(() => this.syncCount())
      this.mutationObserver.observe(track, { childList: true })
    }
    this.syncCount()
  }

  disconnect() {
    if (this.track) {
      this.track.removeEventListener('scroll', this.handleScroll)
      this.track.removeEventListener('keydown', this.handleKeyDown)
    }
    this.mutationObserver?.disconnect()
    this.mutationObserver = undefined
    this.track = undefined
  }

  syncControlled() {
    const opts = this.options.getOptions()
    if (opts.index !== undefined) {
      const clamped = clampSnapIndex(opts.index, this.total)
      if (clamped !== this.activeIndex) {
        this.activeIndex = clamped
        this.scrollToItem(clamped)
        this.options.onUpdate(this.state)
      }
    }
  }

  syncCount() {
    const track = this.track
    if (!track) return
    const nextTotal = track.children.length
    const opts = this.options.getOptions()
    const desired = opts.index !== undefined ? opts.index : this.activeIndex
    const nextIndex = clampSnapIndex(desired, nextTotal)
    if (nextTotal !== this.total || nextIndex !== this.activeIndex) {
      this.total = nextTotal
      this.activeIndex = nextIndex
      this.options.onUpdate(this.state)
    }
  }

  goTo(targetIndex: number) {
    if (this.total <= 0) return
    const next = clampSnapIndex(targetIndex, this.total)
    const opts = this.options.getOptions()
    if (next === this.activeIndex) {
      this.scrollToItem(next)
      return
    }
    if (opts.index === undefined) {
      this.activeIndex = next
      this.scrollToItem(next)
      this.options.onUpdate(this.state)
    }
    opts.onIndexChange?.(next)
  }

  step(delta: -1 | 1) {
    this.goTo(this.activeIndex + delta)
  }

  onKeyDown(event: KeyboardEvent) {
    if (!this.track) return
    // Do not hijack arrow keys inside nested interactive controls like inputs.
    const target = event.target as HTMLElement | null
    if (target && target !== this.track && target.matches('input, textarea, select')) return
    const next = snapRowStepTarget(this.activeIndex, this.total, event.key, this.track)
    if (next === undefined) return
    event.preventDefault()
    this.goTo(next)
  }

  private syncFromScroll() {
    const track = this.track
    if (!track) return
    const children = Array.from(track.children).filter((el): el is HTMLElement => el instanceof HTMLElement)
    if (children.length === 0) return
    const rtl = isRtl(track)
    const offsets = children.map(child => {
      // rtl: DOM offsetLeft has no logical equivalent; RTL offset is measured from the inline-end edge.
      const inlinePos = child.offsetLeft
      if (!rtl) return inlinePos
      return Math.max(0, track.scrollWidth - inlinePos - child.offsetWidth)
    })
    // rtl: DOM scrollLeft is negative in RTL; snapRowIndexFromScroll normalizes with Math.abs.
    const measured = snapRowIndexFromScroll(track.scrollLeft, offsets)
    if (measured !== this.activeIndex) {
      const opts = this.options.getOptions()
      if (opts.index === undefined) {
        this.activeIndex = measured
        this.options.onUpdate(this.state)
      }
      opts.onIndexChange?.(measured)
    }
  }

  private scrollToItem(index: number) {
    const track = this.track
    if (!track) return
    const child = track.children[index] as HTMLElement | undefined
    if (!child) return
    const reduced = createMediaQuery(reducedMotionQuery).getSnapshot()
    const rtl = isRtl(track)
    // rtl: DOM offsetLeft and scrollTo({ left }) have no logical equivalent; RTL uses negative offset.
    const inlinePos = child.offsetLeft
    const offset = rtl
      ? -(Math.max(0, track.scrollWidth - inlinePos - child.offsetWidth))
      : inlinePos
    if (typeof track.scrollTo === 'function') {
      // rtl: ScrollToOptions only exposes `left`; sign is computed from isRtl(track).
      track.scrollTo({ left: offset, behavior: reduced ? 'auto' : 'smooth' })
    } else {
      // rtl: DOM scrollLeft sign is computed from isRtl(track).
      track.scrollLeft = offset
    }
  }
}
