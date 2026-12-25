import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { observeChildSizes } from './child-size.js'
import { isRtl } from './direction.js'
import { cssLength } from './layout.js'

export type OverflowCollapseFrom = 'end' | 'start'

export interface OverflowListItem {
  key: string
  label: string
  href?: string
  disabled?: boolean
  badge?: string
}

export interface OverflowCountOptions {
  gap?: number
  overflowWidth?: number
  minVisible?: number
  maxVisible?: number
}

export interface OverflowCountResult {
  visibleCount: number
  hiddenCount: number
  overflowed: boolean
}

/** A text with `{count}`, or a function for languages whose words change with the number. */
export type OverflowCountText = string | ((count: number) => string)

export interface OverflowListLabels {
  /** Accessible name for the list. */
  listLabel: string
  /** Accessible label for the "+N" trigger button. */
  overflowTriggerLabel: OverflowCountText
  /** Accessible name for the overflow menu popup. */
  overflowMenuLabel: string
  /** Visible text inside the overflow trigger button. */
  moreText: OverflowCountText
}

export interface OverflowListOptions {
  items: readonly OverflowListItem[]
  /** Accessible label for the list. Defaults to "Items". */
  label?: string
  /** Gap between items in pixels or any CSS length. Defaults to 8px. */
  gap?: number | string
  /** Minimum number of items kept visible in the row. Defaults to 0. */
  minVisible?: number
  /** Maximum number of items shown before collapsing the rest. */
  maxVisible?: number
  /** Which end collapses into the overflow menu. Defaults to "end". */
  collapseFrom?: OverflowCollapseFrom
  /** Override UI labels and templates for localisation. */
  labels?: Partial<OverflowListLabels>
  /** Called when an item in the row or overflow menu is activated. */
  onSelect?: (key: string, item: OverflowListItem) => void
  /** Called whenever the visible and hidden counts change. */
  onOverflowChange?: (result: OverflowCountResult) => void
}

export function overflowListLabels(
  labels?: Partial<OverflowListLabels>,
  listLabel?: string,
  i18n: I18nContextValue = defaultI18nContext(),
): OverflowListLabels {
  const { t } = i18n
  return {
    listLabel: listLabel ?? labels?.listLabel ?? t('overflowList.list', 'Items'),
    overflowTriggerLabel: labels?.overflowTriggerLabel
      ?? (count => t('overflowList.showMore', { one: 'Show {count} more item', other: 'Show {count} more items' }, { count })),
    overflowMenuLabel: labels?.overflowMenuLabel ?? t('overflowList.menu', 'More items'),
    moreText: labels?.moreText ?? '+{count}',
  }
}

export function formatOverflowCount(hiddenCount: number, text: OverflowCountText = '+{count}'): string {
  const safe = Number.isFinite(hiddenCount) ? Math.max(0, Math.floor(hiddenCount)) : 0
  return typeof text === 'function' ? text(safe) : text.replaceAll('{count}', String(safe))
}

function sanitizeLength(value: number | undefined, fallback = 0): number {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.max(0, value)
}

/**
 * Pure overflow count calculation shared across layout primitives.
 * Given item widths and available container width, returns how many items fit
 * before showing the overflow trigger (such as "+4").
 */
export function calculateOverflowCount(
  itemWidths: readonly number[],
  containerWidth: number,
  options: OverflowCountOptions = {},
): OverflowCountResult {
  const total = itemWidths.length
  if (total === 0) return { visibleCount: 0, hiddenCount: 0, overflowed: false }

  const gap = sanitizeLength(options.gap, 0)
  const overflowWidth = sanitizeLength(options.overflowWidth, 0)
  const rawMin = options.minVisible === undefined || !Number.isFinite(options.minVisible)
    ? 0
    : Math.max(0, Math.floor(options.minVisible))
  const minVisible = Math.min(rawMin, total)
  const rawMax = options.maxVisible === undefined || !Number.isFinite(options.maxVisible)
    ? total
    : Math.max(0, Math.floor(options.maxVisible))
  const maxVisible = Math.min(Math.max(rawMax, minVisible), total)

  const widths = itemWidths.map(w => sanitizeLength(w, 0))
  const available = sanitizeLength(containerWidth, 0)

  // Check if every item fits without needing an overflow trigger at all.
  if (maxVisible >= total && available > 0) {
    let totalWidth = 0
    for (let i = 0; i < total; i++) {
      totalWidth += widths[i]!
      if (i > 0) totalWidth += gap
    }
    if (totalWidth <= available + 0.5) {
      return { visibleCount: total, hiddenCount: 0, overflowed: false }
    }
  }

  // Overflow is active: reserve space for the "+N" trigger button.
  if (available <= 0) {
    const visibleCount = minVisible
    const hiddenCount = total - visibleCount
    return { visibleCount, hiddenCount, overflowed: hiddenCount > 0 }
  }

  let used = 0
  let fit = 0
  const limit = Math.min(maxVisible, total)
  for (let i = 0; i < limit; i++) {
    const nextUsed = fit === 0 ? widths[i]! : used + gap + widths[i]!
    const willHaveOverflow = i + 1 < total
    const needed = willHaveOverflow
      ? nextUsed + (overflowWidth > 0 ? gap + overflowWidth : 0)
      : nextUsed
    if (needed <= available + 0.5) {
      used = nextUsed
      fit = i + 1
    } else {
      break
    }
  }

  const visibleCount = Math.min(Math.max(fit, minVisible), maxVisible, total)
  const hiddenCount = total - visibleCount
  return { visibleCount, hiddenCount, overflowed: hiddenCount > 0 }
}

/** Splits items into visible row entries and hidden overflow-menu entries. */
export function partitionOverflowItems<T>(
  items: readonly T[],
  visibleCount: number,
  collapseFrom: OverflowCollapseFrom = 'end',
): { visible: T[]; hidden: T[] } {
  const total = items.length
  const safe = Number.isFinite(visibleCount) ? Math.max(0, Math.min(total, Math.floor(visibleCount))) : total
  if (safe >= total) return { visible: [...items], hidden: [] }
  if (collapseFrom === 'start') {
    const split = total - safe
    return { visible: items.slice(split), hidden: items.slice(0, split) }
  }
  return { visible: items.slice(0, safe), hidden: items.slice(safe) }
}

export function overflowListStyle({ gap }: { gap?: number | string }): Record<'--overflow-list-gap', string | undefined> {
  return { '--overflow-list-gap': cssLength(gap) }
}

export interface OverflowMeasureResult {
  containerWidth: number
  itemWidths: number[]
  overflowWidth: number
  gap: number
}

export interface OverflowListControllerOptions {
  getOptions: () => OverflowListOptions
  onUpdate: (state: { visibleCount: number; menuOpen: boolean; activeMenuIndex: number }) => void
  measure?: (root: HTMLElement) => OverflowMeasureResult | null
}

function defaultMeasure(root: HTMLElement): OverflowMeasureResult | null {
  const track = root.querySelector<HTMLElement>('.overflow-list-track')
  if (!track) return null
  const containerWidth = track.getBoundingClientRect().width || track.clientWidth
  if (containerWidth <= 0) return null

  const itemEls = [...track.querySelectorAll<HTMLElement>('[data-overflow-item]')]
  const trigger = track.querySelector<HTMLElement>('.overflow-list-trigger')
  const triggerEntry = trigger?.closest<HTMLElement>('.overflow-list-entry')
  // A hidden element has no width, so show everything for the measurement. Nothing paints in between.
  const shown = [...itemEls, trigger, triggerEntry].filter((el): el is HTMLElement => Boolean(el?.hidden))
  for (const el of shown) el.hidden = false

  const itemWidths = itemEls.map(el => el.getBoundingClientRect().width || el.offsetWidth)
  const overflowWidth = trigger ? (trigger.getBoundingClientRect().width || trigger.offsetWidth || 44) : 44
  const style = getComputedStyle(track)
  const parsedGap = Number.parseFloat(style.columnGap || style.gap || '8')
  const gap = Number.isFinite(parsedGap) ? parsedGap : 8

  for (const el of shown) el.hidden = true

  return { containerWidth, itemWidths, overflowWidth, gap }
}

export class OverflowListController {
  private root: HTMLElement | undefined
  private stopSizes: (() => void) | undefined
  private visibleCount: number
  private reported: OverflowCountResult
  /** Whether a real layout has been measured. A list in a closed tab has none and keeps its last result. */
  private measured = false
  /** The focused row item is about to be hidden. */
  private losingFocus = false
  private menuOpen = false
  private activeMenuIndex = -1
  private readonly options: OverflowListControllerOptions
  private readonly handleDocumentPointerDown: (event: Event) => void
  private readonly handleDocumentKeyDown: (event: KeyboardEvent) => void

  constructor(options: OverflowListControllerOptions) {
    this.options = options
    const initial = options.getOptions()
    const max = initial.maxVisible
    this.visibleCount = max !== undefined && Number.isFinite(max)
      ? Math.min(Math.max(0, Math.floor(max)), initial.items.length)
      : initial.items.length
    this.reported = this.result(initial.items.length)

    this.handleDocumentPointerDown = (event: Event) => {
      if (!this.menuOpen || !this.root) return
      const target = event.target as Node | null
      if (target && !this.root.contains(target)) {
        this.closeMenu(false)
      }
    }
    this.handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (!this.menuOpen) return
      if (event.key === 'Escape') {
        event.preventDefault()
        this.closeMenu(true)
      }
    }
  }

  get state() {
    return {
      visibleCount: this.visibleCount,
      menuOpen: this.menuOpen,
      activeMenuIndex: this.activeMenuIndex,
    }
  }

  connect(root: HTMLElement) {
    this.disconnect()
    this.root = root
    const track = root.querySelector<HTMLElement>('.overflow-list-track')
    if (track) this.stopSizes = observeChildSizes(track, () => { this.rescueFocus(); this.measure() })
    document.addEventListener('pointerdown', this.handleDocumentPointerDown, true)
    document.addEventListener('keydown', this.handleDocumentKeyDown)
    this.measure()
  }

  disconnect() {
    this.stopSizes?.()
    this.stopSizes = undefined
    this.losingFocus = false
    document.removeEventListener('pointerdown', this.handleDocumentPointerDown, true)
    document.removeEventListener('keydown', this.handleDocumentKeyDown)
    this.root = undefined
  }

  /** Apply the current options. Call after the items are rendered. */
  sync() {
    this.measure()
  }

  measure() {
    if (!this.root) return
    const opts = this.options.getOptions()
    const total = opts.items.length
    const measured = (this.options.measure ?? defaultMeasure)(this.root)
    if (total === 0 || !measured || measured.itemWidths.length !== total) {
      const max = opts.maxVisible !== undefined && Number.isFinite(opts.maxVisible)
        ? Math.max(0, Math.floor(opts.maxVisible))
        : total
      this.setVisibleCount(Math.min(max, this.measured ? this.visibleCount : total))
      return
    }
    this.measured = true
    this.root.dataset.measured = ''
    // The row keeps the items next to the end that does not collapse.
    const widths = opts.collapseFrom === 'start' ? [...measured.itemWidths].reverse() : measured.itemWidths
    const result = calculateOverflowCount(widths, measured.containerWidth, {
      gap: measured.gap,
      overflowWidth: measured.overflowWidth,
      minVisible: opts.minVisible,
      maxVisible: opts.maxVisible,
    })
    this.setVisibleCount(result.visibleCount)
  }

  private result(total: number): OverflowCountResult {
    const hiddenCount = total - this.visibleCount
    return { visibleCount: this.visibleCount, hiddenCount, overflowed: hiddenCount > 0 }
  }

  private setVisibleCount(next: number) {
    const opts = this.options.getOptions()
    const total = opts.items.length
    const visibleCount = Math.max(0, Math.min(total, next))
    const changed = visibleCount !== this.visibleCount
    // Hiding the focused item would drop focus to the page.
    if (changed && document.activeElement?.closest('.overflow-list-track') === this.track) this.losingFocus = true
    this.visibleCount = visibleCount
    // The menu lost its last item, or the one that has focus.
    const closing = this.menuOpen && this.activeMenuIndex >= this.hiddenItems().length
    if (closing) {
      this.menuOpen = false
      this.activeMenuIndex = -1
      this.losingFocus = true
    }
    if (changed || closing) this.notify()
    const result = this.result(total)
    if (result.visibleCount !== this.reported.visibleCount || result.hiddenCount !== this.reported.hiddenCount) {
      this.reported = result
      opts.onOverflowChange?.(result)
    }
  }

  private get track(): HTMLElement | null | undefined {
    return this.root?.querySelector<HTMLElement>('.overflow-list-track')
  }

  /** Runs once the new counts are rendered, which changes the size of the entries. */
  private rescueFocus() {
    if (!this.losingFocus) return
    this.losingFocus = false
    const active = document.activeElement
    if (active && active !== document.body && !active.closest('[hidden]')) return
    const controls = [...this.track?.querySelectorAll<HTMLElement>('.overflow-list-item, .overflow-list-trigger') ?? []]
      .filter(control => !control.closest('[hidden]') && !control.matches(':disabled'))
    const target = controls.find(control => control.matches('.overflow-list-trigger')) ?? controls.at(-1)
    target?.focus()
  }

  toggleMenu() {
    if (this.menuOpen) this.closeMenu(true)
    else this.openMenu()
  }

  openMenu(focusIndex?: number) {
    const hidden = this.hiddenItems()
    if (hidden.length === 0) return
    this.menuOpen = true
    const firstEnabled = hidden.findIndex(item => !item.disabled)
    this.activeMenuIndex = focusIndex !== undefined && focusIndex >= 0 && focusIndex < hidden.length
      ? focusIndex
      : firstEnabled
    this.placeMenu()
    this.notify()
    queueMicrotask(() => this.focusActiveMenuItem())
  }

  /** The button follows the last visible item, so the menu ends under it instead of at the far edge. */
  private placeMenu() {
    const trigger = this.track?.querySelector('.overflow-list-trigger')
    const menu = this.root?.querySelector<HTMLElement>('.overflow-list-menu')
    if (!this.root || !trigger || !menu) return
    const root = this.root.getBoundingClientRect()
    const button = trigger.getBoundingClientRect()
    const end = isRtl(this.root) ? button.left - root.left : root.right - button.right
    menu.style.setProperty('--overflow-list-menu-end', `${Math.max(0, Math.round(end))}px`)
  }

  closeMenu(restoreFocus = false) {
    if (!this.menuOpen) return
    this.menuOpen = false
    this.activeMenuIndex = -1
    this.notify()
    if (restoreFocus) {
      queueMicrotask(() => {
        this.root?.querySelector<HTMLElement>('.overflow-list-trigger')?.focus()
      })
    }
  }

  handleTriggerKeyDown(event: KeyboardEvent) {
    const hidden = this.hiddenItems()
    if (hidden.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const first = hidden.findIndex(item => !item.disabled)
      this.openMenu(first)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      let last = -1
      for (let i = hidden.length - 1; i >= 0; i--) {
        if (!hidden[i]!.disabled) { last = i; break }
      }
      this.openMenu(last)
    }
  }

  handleMenuKeyDown(event: KeyboardEvent) {
    const hidden = this.hiddenItems()
    if (hidden.length === 0) return
    const enabledIndices = hidden
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter(idx => idx >= 0)
    if (enabledIndices.length === 0) return

    const currentPos = enabledIndices.indexOf(this.activeMenuIndex)
    let nextIndex: number | undefined
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      nextIndex = enabledIndices[(currentPos + 1) % enabledIndices.length]
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      nextIndex = enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length]
    } else if (event.key === 'Home') {
      event.preventDefault()
      nextIndex = enabledIndices[0]
    } else if (event.key === 'End') {
      event.preventDefault()
      nextIndex = enabledIndices[enabledIndices.length - 1]
    } else if (event.key === 'Tab') {
      this.closeMenu(false)
      return
    }
    if (nextIndex !== undefined) {
      this.activeMenuIndex = nextIndex
      this.notify()
      this.focusActiveMenuItem()
    }
  }

  selectItem(item: OverflowListItem, fromMenu: boolean) {
    if (item.disabled) return
    this.options.getOptions().onSelect?.(item.key, item)
    if (fromMenu) this.closeMenu(true)
  }

  private hiddenItems(): OverflowListItem[] {
    const opts = this.options.getOptions()
    return partitionOverflowItems(opts.items, this.visibleCount, opts.collapseFrom).hidden
  }

  private focusActiveMenuItem() {
    if (!this.root || this.activeMenuIndex < 0) return
    const items = this.root.querySelectorAll<HTMLElement>('.overflow-list-menu [role="menuitem"]')
    items[this.activeMenuIndex]?.focus()
  }

  private notify() {
    this.options.onUpdate(this.state)
  }
}
