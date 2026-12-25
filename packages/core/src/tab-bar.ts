import { Announcer } from './announcer.js'
import { safeNavigationHref } from './bottom-nav.js'
import { inlineArrowStep } from './direction.js'

export interface TabBarItem {
  value: string
  label: string
  /** Real URL destination (renders `<a href>` when set, otherwise `<button role="tab">`). */
  href?: string
  badge?: string | number
  disabled?: boolean
  /** Overrides `closable` for this tab. Ignored when `pinned` is true. */
  closable?: boolean
  /** Keeps the tab non-closable and pinned before unpinned tabs. */
  pinned?: boolean
}

export interface TabBarReorderEvent {
  value: string
  fromIndex: number
  toIndex: number
}

export interface TabBarLabels {
  more: string
  moreCount: (count: number) => string
  moreMenu: string
  add: string
  close: (label: string) => string
  movePrevious: (label: string) => string
  moveNext: (label: string) => string
  moved: (label: string, position: number, total: number) => string
  closed: (label: string) => string
}

export type TabBarOverflowMode = 'more' | 'scroll' | 'none'

export interface TabBarOptions {
  items: readonly TabBarItem[]
  /** Accessible name for the tab bar. Defaults to "Tabs". */
  label?: string
  /** Controlled active tab value. */
  value?: string
  /** Initial active tab value when uncontrolled. */
  defaultValue?: string
  /** Overflow strategy when tabs exceed available width or maxVisible. Defaults to "more". */
  overflow?: TabBarOverflowMode
  /** Explicit cap on visible tabs before moving the rest into the "More" menu. */
  maxVisible?: number
  /** Enables closing tabs by default. */
  closable?: boolean
  /** Shows an "Add tab" button. */
  addable?: boolean
  /** Enables moving/reordering tabs via drag, Alt+Arrow keys, and move controls. */
  reorderable?: boolean
  labels?: Partial<TabBarLabels>
  onSelect?: (value: string, item: TabBarItem, event?: Event) => void
  onClose?: (value: string, item: TabBarItem) => void
  onAdd?: () => void
  onReorder?: (event: TabBarReorderEvent) => void
}

export const defaultTabBarLabels: TabBarLabels = {
  more: 'More',
  moreCount: count => `More (${count})`,
  moreMenu: 'More tabs',
  add: 'Add tab',
  close: label => `Close ${label}`,
  movePrevious: label => `Move ${label} earlier`,
  moveNext: label => `Move ${label} later`,
  moved: (label, position, total) => `Moved ${label} to position ${position} of ${total}`,
  closed: label => `Closed ${label}`,
}

export function resolveTabBarLabels(labels?: Partial<TabBarLabels>): TabBarLabels {
  return { ...defaultTabBarLabels, ...labels }
}

/** Pure immutable helper for applying a TabBar reorder event to an items array. */
export function reorderTabBarItems<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex
    || fromIndex < 0
    || toIndex < 0
    || fromIndex >= items.length
    || toIndex >= items.length
  ) {
    return [...items]
  }
  const next = [...items]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved!)
  return next
}

/** Computes the active tab value after closing `closedValue`. */
export function nextTabAfterClose(
  items: readonly TabBarItem[],
  closedValue: string,
  activeValue: string | undefined,
): string | undefined {
  if (activeValue !== closedValue) return activeValue
  const index = items.findIndex(item => item.value === closedValue)
  if (index < 0) return activeValue
  for (let i = index + 1; i < items.length; i++) {
    if (!items[i]!.disabled) return items[i]!.value
  }
  for (let i = index - 1; i >= 0; i--) {
    if (!items[i]!.disabled) return items[i]!.value
  }
  return undefined
}

export function resolveTabBarValue(
  items: readonly TabBarItem[],
  controlled: string | undefined,
  internal: string | undefined,
): string | undefined {
  if (controlled !== undefined) return controlled
  if (internal !== undefined && items.some(item => item.value === internal && !item.disabled)) {
    return internal
  }
  return items.find(item => !item.disabled)?.value
}

export function isTabClosable(item: TabBarItem, barClosable: boolean | undefined): boolean {
  if (item.pinned || item.disabled) return false
  if (item.closable !== undefined) return item.closable
  return Boolean(barClosable)
}

export interface TabBarOverflowSplit {
  visibleIndices: number[]
  overflowIndices: number[]
}

/**
 * Splits tab indices into directly visible tabs and tabs placed in the "More" overflow menu.
 * Honors `maxVisible` and/or measured widths against `availableWidth`.
 */
export function computeTabBarOverflow(
  count: number,
  options: {
    overflow?: TabBarOverflowMode
    maxVisible?: number
    itemWidths?: readonly number[]
    availableWidth?: number
    moreButtonWidth?: number
    gap?: number
  } = {},
): TabBarOverflowSplit {
  if (count <= 0) return { visibleIndices: [], overflowIndices: [] }
  const mode = options.overflow ?? 'more'
  if (mode !== 'more') {
    return {
      visibleIndices: Array.from({ length: count }, (_, i) => i),
      overflowIndices: [],
    }
  }

  let visibleLimit = count
  if (options.maxVisible !== undefined && Number.isFinite(options.maxVisible)) {
    visibleLimit = Math.min(visibleLimit, Math.max(0, Math.floor(options.maxVisible)))
  }

  const { itemWidths, availableWidth } = options
  if (
    itemWidths
    && itemWidths.length === count
    && availableWidth !== undefined
    && Number.isFinite(availableWidth)
    && availableWidth > 0
  ) {
    const gap = options.gap ?? 4
    const totalNeeded = itemWidths.reduce((sum, w, i) => sum + w + (i > 0 ? gap : 0), 0)
    if (totalNeeded > availableWidth) {
      const moreW = options.moreButtonWidth ?? 84
      const budget = Math.max(0, availableWidth - moreW - gap)
      let used = 0
      let fitCount = 0
      for (let i = 0; i < count; i++) {
        const nextWidth = itemWidths[i]! + (i > 0 ? gap : 0)
        if (used + nextWidth <= budget) {
          used += nextWidth
          fitCount++
        } else {
          break
        }
      }
      visibleLimit = Math.min(visibleLimit, fitCount)
    }
  }

  const visibleIndices: number[] = []
  const overflowIndices: number[] = []
  for (let i = 0; i < count; i++) {
    if (i < visibleLimit) visibleIndices.push(i)
    else overflowIndices.push(i)
  }
  return { visibleIndices, overflowIndices }
}

export interface TabBarItemView {
  item: TabBarItem
  index: number
  href: string | undefined
  active: boolean
  disabled: boolean
  closable: boolean
  canMovePrev: boolean
  canMoveNext: boolean
}

export interface TabBarRenderView {
  isLinkNav: boolean
  activeValue: string | undefined
  visible: TabBarItemView[]
  overflow: TabBarItemView[]
  overflowHasActive: boolean
  labels: TabBarLabels
}

export function buildTabBarView(
  options: TabBarOptions,
  activeValue: string | undefined,
  split: TabBarOverflowSplit,
): TabBarRenderView {
  const labels = resolveTabBarLabels(options.labels)
  const items = options.items
  const isLinkNav = items.length > 0 && items.every(item => item.href !== undefined)
  const pinnedCount = items.filter(item => item.pinned).length

  const toView = (index: number): TabBarItemView => {
    const item = items[index]!
    const disabled = Boolean(item.disabled)
    const active = !disabled && item.value === activeValue
    const minIndex = item.pinned ? 0 : pinnedCount
    const maxIndex = item.pinned ? Math.max(0, pinnedCount - 1) : items.length - 1
    return {
      item,
      index,
      href: disabled ? undefined : safeNavigationHref(item.href),
      active,
      disabled,
      closable: isTabClosable(item, options.closable),
      canMovePrev: Boolean(options.reorderable) && !disabled && index > minIndex,
      canMoveNext: Boolean(options.reorderable) && !disabled && index < maxIndex,
    }
  }

  const visible = split.visibleIndices.map(toView)
  const overflow = split.overflowIndices.map(toView)
  const overflowHasActive = overflow.some(entry => entry.active)

  return { isLinkNav, activeValue, visible, overflow, overflowHasActive, labels }
}

/**
 * Shared DOM interaction controller for TabBar:
 * - ResizeObserver width measurement for overflow into "More"
 * - "More" menu open/close + keyboard navigation + outside click dismissal
 * - RTL-aware horizontal arrow / Home / End focus movement
 * - Alt+ArrowLeft/Right keyboard reordering & HTML5 drag reordering + announcements
 * - Delete/Backspace close on closable tabs
 */
export class TabBarController {
  private readonly root: HTMLElement
  private readonly getOptions: () => TabBarOptions
  private readonly onOverflowChange: (split: TabBarOverflowSplit) => void
  private readonly onMenuOpenChange: (open: boolean) => void
  private readonly requestSelect: (item: TabBarItem, event?: Event) => void
  private readonly requestClose: (item: TabBarItem) => void
  private readonly requestReorder: (fromIndex: number, toIndex: number) => void
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private resizeObserver: ResizeObserver | undefined
  private menuOpen = false
  private draggingIndex = -1
  private lastSplitKey = ''

  constructor(config: {
    root: HTMLElement
    getOptions: () => TabBarOptions
    onOverflowChange: (split: TabBarOverflowSplit) => void
    onMenuOpenChange: (open: boolean) => void
    requestSelect: (item: TabBarItem, event?: Event) => void
    requestClose: (item: TabBarItem) => void
    requestReorder: (fromIndex: number, toIndex: number) => void
  }) {
    this.root = config.root
    this.getOptions = config.getOptions
    this.onOverflowChange = config.onOverflowChange
    this.onMenuOpenChange = config.onMenuOpenChange
    this.requestSelect = config.requestSelect
    this.requestClose = config.requestClose
    this.requestReorder = config.requestReorder
  }

  connect(): void {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort

    this.root.addEventListener('keydown', this.onKeyDown, { signal })
    this.root.addEventListener('dragstart', this.onDragStart, { signal })
    this.root.addEventListener('dragover', this.onDragOver, { signal })
    this.root.addEventListener('drop', this.onDrop, { signal })
    this.root.addEventListener('dragend', this.onDragEnd, { signal })
    document.addEventListener('pointerdown', this.onOutsidePointerDown, { signal })
    document.addEventListener('keydown', this.onDocumentKeyDown, { signal })

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.measure())
      this.resizeObserver.observe(this.root)
    }
    this.measure()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.resizeObserver?.disconnect()
    this.resizeObserver = undefined
    this.announcer.dispose()
    this.menuOpen = false
    this.draggingIndex = -1
  }

  setMenuOpen(open: boolean, restoreFocus = false): void {
    if (this.menuOpen === open) return
    this.menuOpen = open
    this.onMenuOpenChange(open)
    if (!open && restoreFocus) {
      this.root.querySelector<HTMLButtonElement>('.tab-bar-more-trigger')?.focus()
    }
  }

  focusMenuItem(index: number): void {
    const items = this.menuItems()
    if (items.length === 0) return
    const target = items[((index % items.length) + items.length) % items.length]
    target?.focus()
  }

  measure(): void {
    const options = this.getOptions()
    const count = options.items.length
    const list = this.root.querySelector<HTMLElement>('.tab-bar-list')
    const availableWidth = list?.clientWidth ?? 0
    let itemWidths: number[] | undefined
    if (availableWidth > 0 && list) {
      const tabEls = Array.from(list.querySelectorAll<HTMLElement>('.tab-bar-entry'))
      if (tabEls.length === count) {
        const widths = tabEls.map(el => el.offsetWidth)
        if (widths.every(w => w > 0)) itemWidths = widths
      }
    }
    const split = computeTabBarOverflow(count, {
      overflow: options.overflow,
      maxVisible: options.maxVisible,
      itemWidths,
      availableWidth,
    })
    const key = `${split.visibleIndices.join(',')}|${split.overflowIndices.join(',')}`
    if (key !== this.lastSplitKey) {
      this.lastSplitKey = key
      this.onOverflowChange(split)
    }
  }

  announceMove(item: TabBarItem, toIndex: number, total: number): void {
    const labels = resolveTabBarLabels(this.getOptions().labels)
    this.announcer.announce(labels.moved(item.label, toIndex + 1, total))
  }

  announceClose(item: TabBarItem): void {
    const labels = resolveTabBarLabels(this.getOptions().labels)
    this.announcer.announce(labels.closed(item.label))
  }

  private menuItems(): HTMLElement[] {
    const menu = this.root.querySelector<HTMLElement>('.tab-bar-more-menu')
    if (!menu) return []
    return Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'))
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null
    if (!target) return

    // Inside "More" menu
    if (target.closest('.tab-bar-more-menu')) {
      const items = this.menuItems()
      const current = items.indexOf(target.closest<HTMLElement>('[role="menuitem"]')!)
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        this.focusMenuItem(current < 0 ? 0 : current + 1)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        this.focusMenuItem(current < 0 ? items.length - 1 : current - 1)
      } else if (event.key === 'Home') {
        event.preventDefault()
        this.focusMenuItem(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        this.focusMenuItem(items.length - 1)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        this.setMenuOpen(false, true)
      } else if (event.key === 'Tab') {
        this.setMenuOpen(false, false)
      }
      return
    }

    // On "More" trigger
    if (target.closest('.tab-bar-more-trigger')) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        this.setMenuOpen(true, false)
        queueMicrotask(() => this.focusMenuItem(0))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        this.setMenuOpen(true, false)
        queueMicrotask(() => this.focusMenuItem(this.menuItems().length - 1))
      } else if (event.key === 'Escape' && this.menuOpen) {
        event.preventDefault()
        this.setMenuOpen(false, true)
      }
      return
    }

    // On a visible tab control
    const tabEl = target.closest<HTMLElement>('.tab-bar-tab')
    if (!tabEl || !this.root.contains(tabEl)) return
    const options = this.getOptions()
    const value = tabEl.dataset.value
    const itemIndex = options.items.findIndex(entry => entry.value === value)
    const item = itemIndex >= 0 ? options.items[itemIndex] : undefined

    // Alt + ArrowLeft / ArrowRight reorders the focused tab
    if (event.altKey && options.reorderable && item && !item.disabled) {
      const step = inlineArrowStep(event.key, tabEl)
      if (step) {
        const pinnedCount = options.items.filter(entry => entry.pinned).length
        const minIndex = item.pinned ? 0 : pinnedCount
        const maxIndex = item.pinned ? Math.max(0, pinnedCount - 1) : options.items.length - 1
        const nextIndex = itemIndex + step
        if (nextIndex >= minIndex && nextIndex <= maxIndex) {
          event.preventDefault()
          this.requestReorder(itemIndex, nextIndex)
          this.announceMove(item, nextIndex, options.items.length)
          queueMicrotask(() => {
            this.root.querySelector<HTMLElement>(`.tab-bar-tab[data-value="${CSS.escape(item.value)}"]`)?.focus()
          })
        }
        return
      }
    }

    // Delete / Backspace closes a closable tab
    if ((event.key === 'Delete' || event.key === 'Backspace') && item && isTabClosable(item, options.closable)) {
      event.preventDefault()
      this.requestClose(item)
      this.announceClose(item)
      return
    }

    if (event.altKey || event.ctrlKey || event.metaKey) return

    const enabledTabs = Array.from(this.root.querySelectorAll<HTMLElement>('.tab-bar-tab'))
      .filter(el => el.dataset.disabled !== 'true' && !(el as HTMLButtonElement).disabled)
    const currentIdx = enabledTabs.indexOf(tabEl)
    if (currentIdx < 0) return

    const step = inlineArrowStep(event.key, tabEl)
    let nextIdx: number | undefined
    if (step) nextIdx = (currentIdx + step + enabledTabs.length) % enabledTabs.length
    else if (event.key === 'Home') nextIdx = 0
    else if (event.key === 'End') nextIdx = enabledTabs.length - 1

    if (nextIdx === undefined) return
    event.preventDefault()
    const nextTab = enabledTabs[nextIdx]
    if (!nextTab) return
    nextTab.focus()
    // Automatic activation for button tablists; links stay links until Enter/click
    if (nextTab.tagName === 'BUTTON') {
      const nextItem = options.items.find(entry => entry.value === nextTab.dataset.value)
      if (nextItem && !nextItem.disabled) this.requestSelect(nextItem, event)
    }
  }

  private readonly onDragStart = (event: DragEvent): void => {
    const options = this.getOptions()
    if (!options.reorderable) return
    const entry = (event.target as Element | null)?.closest<HTMLElement>('.tab-bar-entry')
    if (!entry) return
    const index = Number(entry.dataset.index)
    if (!Number.isInteger(index)) return
    this.draggingIndex = index
    entry.dataset.dragging = 'true'
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', String(index))
    }
  }

  private readonly onDragOver = (event: DragEvent): void => {
    if (this.draggingIndex < 0) return
    const entry = (event.target as Element | null)?.closest<HTMLElement>('.tab-bar-entry')
    if (!entry) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  }

  private readonly onDrop = (event: DragEvent): void => {
    if (this.draggingIndex < 0) return
    const entry = (event.target as Element | null)?.closest<HTMLElement>('.tab-bar-entry')
    if (!entry) return
    event.preventDefault()
    const toIndex = Number(entry.dataset.index)
    const fromIndex = this.draggingIndex
    this.draggingIndex = -1
    if (Number.isInteger(toIndex) && fromIndex !== toIndex) {
      const options = this.getOptions()
      const item = options.items[fromIndex]
      if (item) {
        this.requestReorder(fromIndex, toIndex)
        this.announceMove(item, toIndex, options.items.length)
      }
    }
  }

  private readonly onDragEnd = (): void => {
    this.draggingIndex = -1
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-dragging="true"]')) {
      delete el.dataset.dragging
    }
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (!this.menuOpen) return
    const wrap = this.root.querySelector('.tab-bar-more')
    if (wrap && event.target instanceof Node && wrap.contains(event.target)) return
    this.setMenuOpen(false, false)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (this.menuOpen && event.key === 'Escape') {
      event.preventDefault()
      this.setMenuOpen(false, true)
    }
  }
}
