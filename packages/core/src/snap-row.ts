import { Announcer } from './announcer.js'
import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { observeChildSizes } from './child-size.js'
import { inlineArrowStep, isRtl } from './direction.js'
import { cssLength } from './layout.js'
import { liveStatusInterval } from './live-status.js'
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
  /** Called when a button, key, swipe, or a removed card changes the active card. */
  onIndexChange?: (index: number) => void
}

export function snapRowLabels(
  labels?: Partial<SnapRowLabels>,
  label?: string,
  i18n: I18nContextValue = defaultI18nContext(),
): SnapRowLabels {
  const { t } = i18n
  return {
    label: label ?? labels?.label ?? t('snapRow.label', 'Card row'),
    previous: labels?.previous ?? t('snapRow.previous', 'Previous card'),
    next: labels?.next ?? t('snapRow.next', 'Next card'),
    position: labels?.position ?? '{current} / {total}',
    item: labels?.item ?? t('snapRow.item', 'Go to card {index} of {total}'),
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

/**
 * Finds the nearest snapped card index for a scroll offset (supports negative RTL scrollLeft).
 * With `limit`, the furthest the row scrolls, a row at its end reports the last card:
 * with several cards in view the last ones never reach their own snap position.
 */
export function snapRowIndexFromScroll(scrollOffset: number, offsets: readonly number[], limit?: number): number {
  if (offsets.length === 0) return 0
  const pos = Number.isFinite(scrollOffset) ? Math.abs(scrollOffset) : 0
  if (limit !== undefined && limit > 1 && pos >= limit - 1) return offsets.length - 1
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
export function snapRowStepTarget(current: number, total: number, key: string, track: Element): number | undefined {
  if (total <= 0) return undefined
  const safe = clampSnapIndex(current, total)
  if (key === 'Home') return 0
  if (key === 'End') return total - 1
  const step = key === 'PageUp' ? -1 : key === 'PageDown' ? 1 : inlineArrowStep(key, track)
  return step === undefined ? undefined : clampSnapIndex(safe + step, total)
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

/** Two scroll positions this close are the same place. */
const samePlace = 2

export class SnapRowController {
  private track: HTMLElement | undefined
  private stopSizes: (() => void) | undefined
  private listeners: AbortController | undefined
  private activeIndex: number
  private total = 0
  /** Whether the first cards have been shown at the initial index. */
  private placed = false
  /** Card a scroll started here is moving to. The cards it passes are not the reader's choice. */
  private scrollingTo: number | undefined
  /** Card the reader scrolled to that a controlled owner has not answered for yet. */
  private requested: number | undefined
  /** Passing several cards quickly speaks only the last one. */
  private announcer: Announcer | undefined
  private readonly options: SnapRowControllerOptions

  constructor(options: SnapRowControllerOptions) {
    this.options = options
    const init = options.getOptions()
    this.activeIndex = init.index ?? init.defaultIndex ?? 0
  }

  get state() {
    return { index: this.activeIndex, total: this.total }
  }

  connect(track: HTMLElement) {
    this.disconnect()
    this.track = track
    this.announcer = new Announcer({ minInterval: liveStatusInterval })
    this.listeners = new AbortController()
    const { signal } = this.listeners
    const passive = { signal, passive: true }
    track.addEventListener('scroll', () => this.syncFromScroll(), passive)
    track.addEventListener('scrollend', () => this.settle(), passive)
    track.addEventListener('keydown', event => this.onKeyDown(event), { signal })
    // Once the reader takes over, wherever the scroll goes is their choice.
    for (const name of ['wheel', 'touchmove', 'pointerdown'] as const) {
      track.addEventListener(name, () => { this.scrollingTo = undefined }, passive)
    }
    this.stopSizes = observeChildSizes(track, () => { this.syncCount(); this.syncStatic() })
    this.syncCount()
    this.syncStatic()
  }

  disconnect() {
    this.announcer?.dispose()
    this.announcer = undefined
    this.listeners?.abort()
    this.listeners = undefined
    this.stopSizes?.()
    this.stopSizes = undefined
    this.scrollingTo = undefined
    this.requested = undefined
    this.track = undefined
  }

  syncControlled() {
    const { index } = this.options.getOptions()
    if (index === undefined || this.total === 0) return
    const clamped = clampSnapIndex(index, this.total)
    if (clamped === this.activeIndex) return
    const scrolledHere = this.requested === clamped
    this.requested = undefined
    this.activeIndex = clamped
    // The reader's own scroll already brought this card into place.
    if (!scrolledHere) this.scrollToItem(clamped)
    this.moved()
  }

  syncCount() {
    const { track } = this
    if (!track) return
    const nextTotal = track.children.length
    const opts = this.options.getOptions()
    const desired = opts.index ?? this.activeIndex
    // Cards can arrive after the row, so an index without cards waits for them.
    const nextIndex = nextTotal > 0 ? clampSnapIndex(desired, nextTotal) : this.activeIndex
    const moved = nextIndex !== this.activeIndex
    if (nextTotal !== this.total || moved) {
      this.total = nextTotal
      this.activeIndex = nextIndex
      this.options.onUpdate(this.state)
      if (moved && this.placed && opts.index === undefined) opts.onIndexChange?.(nextIndex)
    }
    if (!this.placed && nextTotal > 0) {
      this.placed = true
      if (nextIndex > 0) this.scrollToItem(nextIndex, true)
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
      this.moved()
    }
    opts.onIndexChange?.(next)
  }

  /** Move to the next card that changes what is in view. */
  step(delta: -1 | 1) {
    const { stops, limit } = this.measure()
    if (limit <= 1) {
      this.goTo(this.activeIndex + delta)
      return
    }
    const from = stops[this.activeIndex] ?? 0
    if (delta === 1) {
      const next = stops.findIndex((stop, index) => index > this.activeIndex && stop > from + samePlace)
      // The last cards share the end of the row, so reaching it means reaching the last one.
      this.goTo(next === -1 || stops[next]! >= limit - 1 ? this.total - 1 : next)
    } else {
      let previous = this.activeIndex - 1
      while (previous > 0 && stops[previous]! >= from - samePlace) previous -= 1
      this.goTo(previous)
    }
  }

  private moved() {
    this.options.onUpdate(this.state)
    const { label, labels } = this.options.getOptions()
    this.announcer?.announce(snapRowPositionText(this.activeIndex, this.total, snapRowLabels(labels, label).position))
  }

  private onKeyDown(event: KeyboardEvent) {
    const { track } = this
    // Keys belong to the cards' own controls unless the row itself has focus.
    if (!track || event.target !== track) {
      this.scrollingTo = undefined
      return
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const next = snapRowStepTarget(this.activeIndex, this.total, event.key, track)
    if (next === undefined) return
    event.preventDefault()
    if (event.key === 'Home' || event.key === 'End') this.goTo(next)
    else if (next !== this.activeIndex) this.step(next > this.activeIndex ? 1 : -1)
  }

  /** Scroll position that puts each card in place, from the start edge in both text directions. */
  private measure(): { stops: number[]; limit: number; position: number } {
    const { track } = this
    if (!track) return { stops: [], limit: 0, position: 0 }
    const cards = Array.from(track.children) as HTMLElement[]
    const limit = Math.max(0, track.scrollWidth - track.clientWidth)
    const align = this.options.getOptions().snapAlign ?? 'start'
    const rtl = isRtl(track)
    // Distances between cards do not depend on where the row sits on the page.
    // rtl: a card starts at its right edge there.
    const start = (card: HTMLElement) => card.offsetLeft + (rtl ? card.offsetWidth : 0)
    const first = cards[0] ? start(cards[0]) : 0
    const stops = cards.map(card => {
      const free = track.clientWidth - card.offsetWidth
      const lead = align === 'center' ? free / 2 : align === 'end' ? free : 0
      return Math.min(limit, Math.max(0, Math.abs(start(card) - first) - lead))
    })
    return { stops, limit, position: Math.abs(track.scrollLeft) }
  }

  private syncFromScroll() {
    const { stops, limit, position } = this.measure()
    if (stops.length === 0) return
    if (this.scrollingTo !== undefined) {
      if (Math.abs(position - (stops[this.scrollingTo] ?? 0)) < samePlace) this.scrollingTo = undefined
      return
    }
    const shown = this.requested ?? this.activeIndex
    // Cards that share the end of the row are all in place there.
    if (Math.abs(position - (stops[shown] ?? 0)) < samePlace) return
    const measured = snapRowIndexFromScroll(position, stops, limit)
    if (measured === shown) return
    const opts = this.options.getOptions()
    if (opts.index === undefined) {
      this.activeIndex = measured
      this.moved()
    } else {
      this.requested = measured
    }
    opts.onIndexChange?.(measured)
  }

  private settle() {
    this.scrollingTo = undefined
    this.syncFromScroll()
    if (this.requested === undefined || this.requested === this.activeIndex) {
      this.requested = undefined
      return
    }
    // The owner kept its card, so show that one again.
    this.requested = undefined
    this.scrollToItem(this.activeIndex)
  }

  /** A row whose cards all fit has nothing to scroll, so the stylesheet removes its controls. */
  private syncStatic() {
    const { track } = this
    if (!track || track.clientWidth === 0) return
    const fits = track.scrollWidth - track.clientWidth <= 1
    track.parentElement?.toggleAttribute('data-static', fits)
  }

  private scrollToItem(index: number, instant = false) {
    const { track } = this
    const { stops, position } = this.measure()
    const stop = stops[index]
    if (!track || stop === undefined) return
    if (this.scrollingTo === undefined && Math.abs(position - stop) < samePlace) return
    this.scrollingTo = index
    const reduced = instant || createMediaQuery(reducedMotionQuery).getSnapshot()
    // rtl: scroll positions count down from zero there.
    track.scrollTo({ left: isRtl(track) ? -stop : stop, behavior: reduced ? 'instant' : 'smooth' })
  }
}
