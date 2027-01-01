import { acceptsSelection } from './activation.js'
import { Announcer } from './announcer.js'
import { safeNavigationHref } from './bottom-nav.js'
import { columnGap, elementWidth, observeChildSizes, readShown } from './child-size.js'
import { inlineArrowStep } from './direction.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { calculateOverflowCount } from './overflow-list.js'
import { focusWhenShown } from './panel-focus.js'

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
  /** Id of the panel this tab shows, for `aria-controls`. Ignored for links. */
  panelId?: string
}

export interface TabBarReorderEvent {
  value: string
  fromIndex: number
  toIndex: number
}

export interface TabBarLabels {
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
  /** Explicit cap on visible tabs before moving the rest into the "More" menu. The current tab always stays visible. */
  maxVisible?: number
  /** Enables closing tabs by default. */
  closable?: boolean
  /** Shows an "Add tab" button. */
  addable?: boolean
  /** Enables moving tabs by dragging, with Alt+Arrow keys, and with two buttons for the current tab. */
  reorderable?: boolean
  labels?: Partial<TabBarLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  onSelect?: (value: string, item: TabBarItem, event?: Event) => void
  onClose?: (value: string, item: TabBarItem) => void
  onAdd?: () => void
  onReorder?: (event: TabBarReorderEvent) => void
}

const tabBarLabels = /* @__PURE__ */ labelTable<TabBarLabels>(({ t }) => ({
  moreCount: count => t('tabBar.moreCount', 'More ({count})', { count }),
  moreMenu: t('tabBar.moreMenu', 'More tabs'),
  add: t('tabBar.add', 'Add tab'),
  close: label => t('tabBar.close', 'Close {label}', { label }),
  movePrevious: label => t('tabBar.movePrevious', 'Move {label} earlier', { label }),
  moveNext: label => t('tabBar.moveNext', 'Move {label} later', { label }),
  moved: (label, position, total) => t('tabBar.moved', 'Moved {label} to position {position} of {total}', { label, position, total }),
  closed: label => t('tabBar.closed', 'Closed {label}', { label }),
}))

/** The English texts. Pass `i18n` to the component for the language of the page. */
export const defaultTabBarLabels: TabBarLabels = /* @__PURE__ */ tabBarLabels()

export function resolveTabBarLabels(labels?: Partial<TabBarLabels>, i18n?: I18nContextValue): TabBarLabels {
  return tabBarLabels(labels, i18n)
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

/** Finds the tab that takes the place of `value` when it disappears: the next enabled one, else the previous. */
function heirOf(before: readonly TabBarItem[], value: string, now: readonly TabBarItem[]): string | undefined {
  const index = before.findIndex(item => item.value === value)
  const candidates = [...before.slice(index + 1), ...before.slice(0, Math.max(0, index)).reverse()]
  return candidates.find(({ value }) => now.some(item => item.value === value && !item.disabled))?.value
}

/** First and last index a tab may move to: pinned tabs stay together at the start. */
function moveRange(items: readonly TabBarItem[], item: TabBarItem): [first: number, last: number] {
  const pinned = items.filter(entry => entry.pinned).length
  return item.pinned ? [0, pinned - 1] : [pinned, items.length - 1]
}

export interface TabBarOverflowSplit {
  visibleIndices: number[]
  overflowIndices: number[]
}

/**
 * Splits tab indices into directly visible tabs and tabs placed in the "More" overflow menu.
 * Honors `maxVisible` and measured widths against `availableWidth`. The tab at `leadIndex` (the current one)
 * takes the first place, so it never moves into the menu.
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
    leadIndex?: number
  } = {},
): TabBarOverflowSplit {
  const all = Array.from({ length: Math.max(0, count) }, (_, index) => index)
  if ((options.overflow ?? 'more') !== 'more' || all.length === 0) return { visibleIndices: all, overflowIndices: [] }

  const { itemWidths, availableWidth, maxVisible } = options
  const lead = all[options.leadIndex ?? 0] ?? 0
  const order = [lead, ...all.filter(index => index !== lead)]
  const measured = itemWidths?.length === count && availableWidth !== undefined && availableWidth > 0
  const visibleCount = measured
    ? calculateOverflowCount(order.map(index => itemWidths[index]!), availableWidth, {
        gap: options.gap ?? 4,
        overflowWidth: options.moreButtonWidth ?? 84,
        minVisible: 1,
        maxVisible,
      }).visibleCount
    : maxVisible !== undefined && Number.isFinite(maxVisible) ? Math.max(1, Math.floor(maxVisible)) : count
  const visible = new Set(order.slice(0, visibleCount))
  return {
    visibleIndices: all.filter(index => visible.has(index)),
    overflowIndices: all.filter(index => !visible.has(index)),
  }
}

export interface TabBarItemView {
  item: TabBarItem
  index: number
  href: string | undefined
  active: boolean
  disabled: boolean
  closable: boolean
  /** In the "More" menu now. The tab itself stays in the page, hidden, so its width can be measured. */
  hidden: boolean
  /** The one tab the Tab key reaches in a tab list. */
  tabStop: boolean
  canMovePrev: boolean
  canMoveNext: boolean
}

export interface TabBarRenderView {
  isLinkNav: boolean
  activeValue: string | undefined
  /** Every tab in order, including those hidden in the menu. */
  entries: TabBarItemView[]
  overflow: TabBarItemView[]
  /** The current tab, which the move buttons and the separate close button act on. */
  current: TabBarItemView | undefined
  /** A tab list may contain only tabs, so its crosses are for the pointer and one real button closes the current tab. */
  closeCurrent: boolean
  labels: TabBarLabels
}

/** `visibleCount` is what the controller measured; without it only `maxVisible` applies. */
export function buildTabBarView(
  options: TabBarOptions,
  activeValue: string | undefined,
  visibleCount?: number,
): TabBarRenderView {
  const { items } = options
  const isLinkNav = items.length > 0 && items.every(item => item.href !== undefined)
  const leadIndex = leadTabIndex(items, activeValue)
  const { overflowIndices } = computeTabBarOverflow(items.length, {
    overflow: options.overflow,
    maxVisible: visibleCount ?? options.maxVisible,
    leadIndex,
  })
  const overflowed = new Set(overflowIndices)

  const entries = items.map((item, index): TabBarItemView => {
    const disabled = Boolean(item.disabled)
    const [first, last] = moveRange(items, item)
    return {
      item,
      index,
      href: disabled ? undefined : safeNavigationHref(item.href),
      active: !disabled && item.value === activeValue,
      disabled,
      closable: isTabClosable(item, options.closable),
      hidden: overflowed.has(index),
      tabStop: index === leadIndex && !disabled,
      canMovePrev: Boolean(options.reorderable) && !disabled && index > first,
      canMoveNext: Boolean(options.reorderable) && !disabled && index < last,
    }
  })
  const current = entries.find(entry => entry.active)

  return {
    isLinkNav,
    activeValue,
    entries,
    overflow: entries.filter(entry => entry.hidden),
    current,
    closeCurrent: !isLinkNav && Boolean(current?.closable),
    labels: resolveTabBarLabels(options.labels, options.i18n),
  }
}

/** The current tab, or the first enabled one when the value matches no tab. */
function leadTabIndex(items: readonly TabBarItem[], activeValue: string | undefined): number {
  const active = items.findIndex(item => item.value === activeValue && !item.disabled)
  return active >= 0 ? active : Math.max(0, items.findIndex(item => !item.disabled))
}

export interface TabBarControllerConfig {
  root: HTMLElement
  getOptions: () => TabBarOptions
  /** The value the bar keeps itself. It matters only while `value` is not set. */
  getValue: () => string | undefined
  setValue: (value: string) => void
  /** How many tabs fit, to pass to `buildTabBarView`. Undefined means that nothing limits them. */
  onVisibleCountChange: (count: number | undefined) => void
  onMenuOpenChange: (open: boolean) => void
  onSelect: (item: TabBarItem, event: Event) => void
  onClose: (item: TabBarItem) => void
  onAdd: () => void
  onReorder: (event: TabBarReorderEvent) => void
}

/**
 * Behavior of a rendered TabBar. It listens on the root, so an adapter only renders `buildTabBarView`
 * and calls `sync()` after every render.
 * - Measures the tabs and moves those that do not fit into the "More" menu.
 * - Keys: arrows, Home and End move between tabs, Delete closes, Alt+Arrow moves a tab.
 * - Focus goes to a neighbour when the focused tab closes, and to "More" when it folds away.
 * - Announces a closed or moved tab once the owner has really changed the items.
 */
export class TabBarController {
  private readonly config: TabBarControllerConfig
  private readonly root: HTMLElement
  private announcer = new Announcer()
  private abort: AbortController | undefined
  private stopSizes: (() => void) | undefined
  private cancelMenuFocus: (() => void) | undefined
  private menuOpen = false
  private visibleCount: number | undefined
  private items: readonly TabBarItem[] = []
  private active: string | undefined
  private dragging: string | undefined
  /** Requests the owner has not answered yet. */
  private closing: string | undefined
  private moving: { value: string; from: number; refocus: boolean } | undefined
  /** Tab picked in the menu: it takes focus as soon as it is in the row. */
  private picked: string | undefined
  private focused: { element: HTMLElement; value: string | undefined; menuIndex: number } | undefined

  constructor(config: TabBarControllerConfig) {
    this.config = config
    this.root = config.root
  }

  connect(): void {
    if (this.abort) return
    this.abort = new AbortController()
    this.announcer = new Announcer()
    const { signal } = this.abort

    this.root.addEventListener('click', this.onClick, { signal })
    this.root.addEventListener('mousedown', this.onMouseDown, { signal })
    this.root.addEventListener('keydown', this.onKeyDown, { signal })
    this.root.addEventListener('focusin', this.onFocusIn, { signal })
    this.root.addEventListener('focusout', this.onFocusOut, { signal })
    this.root.addEventListener('dragstart', this.onDragStart, { signal })
    this.root.addEventListener('dragover', this.onDragOver, { signal })
    this.root.addEventListener('drop', this.onDrop, { signal })
    this.root.addEventListener('dragend', this.onDragEnd, { signal })
    document.addEventListener('pointerdown', this.onOutsidePointerDown, { signal })
    document.addEventListener('keydown', this.onDocumentKeyDown, { signal })

    const list = this.find('.tab-bar-list')
    if (list) this.stopSizes = observeChildSizes(list, () => this.sync())
    this.items = []
    this.active = undefined
    this.sync()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.stopSizes?.()
    this.cancelMenuFocus?.()
    this.announcer.dispose()
    if (this.menuOpen) this.setMenuOpen(false)
    this.dragging = this.closing = this.moving = this.picked = this.focused = undefined
  }

  /** Call after every render: measures the tabs again and follows what the owner changed. */
  sync(): void {
    if (!this.abort) return
    const options = this.config.getOptions()
    const before = this.items
    const wasActive = this.active
    this.items = options.items
    this.active = resolveTabBarValue(options.items, options.value, this.config.getValue())

    const gone = (value: string | undefined): value is string =>
      value !== undefined && before.some(item => item.value === value) && !options.items.some(item => item.value === value)
    if (options.value === undefined && gone(wasActive)) {
      const heir = heirOf(before, wasActive, options.items)
      if (heir !== undefined && heir !== this.active) {
        this.active = heir
        this.config.setValue(heir)
      }
    }
    if (this.focused && gone(this.focused.value)) {
      // In a tab list focus belongs on the current tab. Links have no such rule, so the neighbour takes it.
      this.focused.value = this.find('[role="tablist"]') ? this.active : heirOf(before, this.focused.value, options.items)
    }

    this.announceChanges(before, options)
    this.measure(options)
    if (this.menuOpen && this.menuItems().length === 0) this.setMenuOpen(false)
    this.keepFocus()
  }

  setMenuOpen(open: boolean, focus: 'first' | 'last' | 'trigger' | 'none' = 'none'): void {
    this.cancelMenuFocus?.()
    this.cancelMenuFocus = undefined
    if (this.menuOpen !== open) {
      this.menuOpen = open
      this.config.onMenuOpenChange(open)
    }
    if (focus === 'trigger') {
      this.find('.tab-bar-more-trigger')?.focus()
      return
    }
    const menu = this.find('.tab-bar-more-menu')
    if (!open || focus === 'none' || !menu) return
    this.cancelMenuFocus = focusWhenShown(menu, () => this.menuItems().at(focus === 'last' ? -1 : 0)?.focus())
  }

  private select(item: TabBarItem, event: Event): void {
    if (this.config.getOptions().value === undefined) this.config.setValue(item.value)
    this.config.onSelect(item, event)
  }

  private close(item: TabBarItem | undefined): void {
    if (!item || !isTabClosable(item, this.config.getOptions().closable)) return
    this.closing = item.value
    this.config.onClose(item)
  }

  private move(item: TabBarItem | undefined, target: number, refocus = false): void {
    const { items, reorderable } = this.config.getOptions()
    const fromIndex = item ? items.indexOf(item) : -1
    if (!item || item.disabled || !reorderable || fromIndex < 0) return
    const [first, last] = moveRange(items, item)
    const toIndex = Math.min(Math.max(target, first), last)
    if (toIndex === fromIndex) return
    this.moving = { value: item.value, from: fromIndex, refocus }
    this.config.onReorder({ value: item.value, fromIndex, toIndex })
  }

  private announceChanges(before: readonly TabBarItem[], options: TabBarOptions): void {
    const labels = resolveTabBarLabels(options.labels, options.i18n)
    const closed = before.find(item => item.value === this.closing)
    if (closed && !options.items.some(item => item.value === closed.value)) {
      this.closing = undefined
      this.announcer.announce(labels.closed(closed.label))
    }
    const { moving } = this
    if (!moving) return
    const index = options.items.findIndex(item => item.value === moving.value)
    if (index === moving.from) return
    this.moving = undefined
    if (index < 0) return
    this.announcer.announce(labels.moved(options.items[index]!.label, index + 1, options.items.length))
    // Moving an element in the page can drop its focus.
    if (moving.refocus) this.tab(moving.value)?.focus()
  }

  private measure(options: TabBarOptions): void {
    let next: number | undefined
    if ((options.overflow ?? 'more') === 'more') {
      const list = this.find('.tab-bar-list')
      const more = this.find('.tab-bar-more')
      const entries = [...this.root.querySelectorAll<HTMLElement>('.tab-bar-entry')]
      // The new items are not rendered yet: the next sync measures them.
      if (!list || !more || entries.length !== options.items.length) return
      next = readShown([...entries, more], () => {
        const listWidth = elementWidth(list)
        if (listWidth <= 0) return this.visibleCount
        this.root.dataset.measured = ''
        const gap = columnGap(list, 4)
        const moreWidth = elementWidth(more)
        return computeTabBarOverflow(entries.length, {
          maxVisible: options.maxVisible,
          itemWidths: entries.map(elementWidth),
          // "More" stands next to the list and takes its place only while it is shown.
          availableWidth: listWidth + columnGap(this.root, 4) + moreWidth,
          moreButtonWidth: moreWidth,
          gap,
          leadIndex: leadTabIndex(options.items, this.active),
        }).visibleIndices.length
      })
    }
    if (next === this.visibleCount) return
    this.visibleCount = next
    this.config.onVisibleCountChange(next)
  }

  /** Focus that a render took away goes to the nearest control instead of the start of the page. */
  private keepFocus(): void {
    const current = document.activeElement
    const alive = current instanceof HTMLElement && current !== document.body && !current.closest('[hidden]')
    if (this.picked !== undefined) {
      const tab = this.tab(this.picked)
      if (alive && !current.matches('.tab-bar-more-trigger')) this.picked = undefined
      else if (tab) {
        this.picked = undefined
        tab.focus()
        return
      }
    }
    const lost = this.focused
    if (!lost || (lost.element.isConnected && !lost.element.closest('[hidden]'))) return
    this.focused = undefined
    if (alive) return
    const menuItems = this.menuOpen && lost.menuIndex >= 0 ? this.menuItems() : []
    const target = menuItems[Math.min(lost.menuIndex, menuItems.length - 1)]
      ?? this.tab(lost.value)
      ?? (lost.value !== undefined ? this.find('.tab-bar-more:not([hidden]) .tab-bar-more-trigger') : undefined)
      ?? this.tab(this.active)
      ?? this.visibleTabs()[0]
      ?? this.find('.tab-bar-add')
    target?.focus()
  }

  private find(selector: string): HTMLElement | null {
    return this.root.querySelector<HTMLElement>(selector)
  }

  private visibleTabs(): HTMLElement[] {
    return [...this.root.querySelectorAll<HTMLElement>('.tab-bar-entry:not([hidden]) .tab-bar-tab:not([data-disabled="true"])')]
  }

  private tab(value: string | undefined): HTMLElement | undefined {
    return value === undefined ? undefined : this.visibleTabs().find(tab => tab.dataset.value === value)
  }

  private menuItems(): HTMLElement[] {
    return [...this.root.querySelectorAll<HTMLElement>('.tab-bar-more-item:not([aria-disabled="true"])')]
  }

  private itemOf(element: Element): TabBarItem | undefined {
    const value = element.closest<HTMLElement>('[data-value]')?.dataset.value
    return this.config.getOptions().items.find(item => item.value === value)
  }

  private readonly onClick = (event: MouseEvent): void => {
    const control = event.target instanceof Element ? event.target.closest<HTMLElement>('a, button') : null
    if (!control || !this.root.contains(control)) return
    if (control.matches('.tab-bar-more-trigger')) this.setMenuOpen(!this.menuOpen, 'first')
    else if (control.matches('.tab-bar-add')) this.config.onAdd()
    else if (control.matches('.tab-bar-close')) this.close(this.itemOf(control))
    else if (control.matches('.tab-bar-move-btn')) {
      const item = this.itemOf(control)
      if (item) this.move(item, this.config.getOptions().items.indexOf(item) + Number(control.dataset.step))
    } else if (control.matches('.tab-bar-tab, .tab-bar-more-item')) {
      const item = this.itemOf(control)
      if (!item || !acceptsSelection(event, item.disabled)) return
      if (control.matches('.tab-bar-more-item')) {
        this.picked = item.value
        this.setMenuOpen(false, 'trigger')
      }
      this.select(item, event)
    }
  }

  /** A cross that screen readers do not see must not take focus either. */
  private readonly onMouseDown = (event: MouseEvent): void => {
    if (event.target instanceof Element && event.target.closest('.tab-bar-close[aria-hidden="true"]')) event.preventDefault()
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!(event.target instanceof Element)) return
    const menuItem = event.target.closest<HTMLElement>('.tab-bar-more-item')
    const tab = event.target.closest<HTMLElement>('.tab-bar-tab')
    if (event.target.closest('.tab-bar-more-trigger')) this.onTriggerKey(event)
    else if (event.target.closest('.tab-bar-more-menu')) this.onMenuKey(event, menuItem)
    else if (tab) this.onTabKey(event, tab)
  }

  private onTriggerKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    this.setMenuOpen(true, event.key === 'ArrowUp' ? 'last' : 'first')
  }

  private onMenuKey(event: KeyboardEvent, menuItem: HTMLElement | null): void {
    const items = this.menuItems()
    const index = menuItem ? items.indexOf(menuItem) : -1
    let next: number
    if (event.key === 'ArrowDown') next = (index + 1) % items.length
    else if (event.key === 'ArrowUp') next = index <= 0 ? items.length - 1 : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    else {
      if (event.key === 'Tab') this.setMenuOpen(false)
      else if (event.key === 'Escape') {
        event.preventDefault()
        this.setMenuOpen(false, 'trigger')
      } else if (menuItem) this.onCloseKey(event, menuItem)
      return
    }
    event.preventDefault()
    items[next]?.focus()
  }

  private onCloseKey(event: KeyboardEvent, control: HTMLElement): boolean {
    if (event.key !== 'Delete' && event.key !== 'Backspace') return false
    const item = this.itemOf(control)
    if (!item || !isTabClosable(item, this.config.getOptions().closable)) return false
    event.preventDefault()
    this.close(item)
    return true
  }

  private onTabKey(event: KeyboardEvent, tab: HTMLElement): void {
    if (this.onCloseKey(event, tab)) return
    const step = inlineArrowStep(event.key, tab)
    const { items, reorderable } = this.config.getOptions()
    if (event.altKey && step && reorderable) {
      // Alt+Left is "back" in some browsers, also when the tab is already at the end.
      event.preventDefault()
      const item = this.itemOf(tab)
      if (item) this.move(item, items.indexOf(item) + step, true)
      return
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return

    const tabs = this.visibleTabs()
    const index = tabs.indexOf(tab)
    const next = step ? tabs.at((index + step) % tabs.length) : { Home: tabs[0], End: tabs.at(-1) }[event.key]
    if (index < 0 || !next) return
    event.preventDefault()
    next.focus()
    // A tab shows its panel at once. A link waits for Enter.
    const item = this.itemOf(next)
    if (item && next.localName === 'button') this.select(item, event)
  }

  private readonly onFocusIn = (event: FocusEvent): void => {
    const element = event.target as HTMLElement
    const menuItem = element.closest<HTMLElement>('.tab-bar-more-row')?.querySelector<HTMLElement>('.tab-bar-more-item')
    const value = element.closest('.tab-bar-actions') ? undefined : element.closest<HTMLElement>('[data-value]')?.dataset.value
    this.focused = { element, value, menuIndex: menuItem ? this.menuItems().indexOf(menuItem) : -1 }
  }

  private readonly onFocusOut = (event: FocusEvent): void => {
    const element = event.target as HTMLElement
    if (event.relatedTarget) {
      this.focused = undefined
      return
    }
    // The person left, unless a render is taking this element away right now.
    queueMicrotask(() => {
      const left = element.isConnected && !element.closest('[hidden]') && document.activeElement !== element
      if (left && this.focused?.element === element) this.focused = undefined
    })
  }

  private readonly onDragStart = (event: DragEvent): void => {
    if (!this.config.getOptions().reorderable || !(event.target instanceof Element)) return
    const entry = event.target.closest<HTMLElement>('.tab-bar-entry')
    if (!entry) return
    this.dragging = entry.dataset.value
    entry.dataset.dragging = 'true'
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', this.itemOf(entry)?.label ?? '')
    }
  }

  private readonly onDragOver = (event: DragEvent): void => {
    if (this.dragging === undefined || !(event.target as Element).closest('.tab-bar-entry')) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  }

  private readonly onDrop = (event: DragEvent): void => {
    const entry = (event.target as Element).closest<HTMLElement>('.tab-bar-entry')
    if (this.dragging === undefined || !entry) return
    event.preventDefault()
    const { items } = this.config.getOptions()
    const over = this.itemOf(entry)
    if (over) this.move(items.find(item => item.value === this.dragging), items.indexOf(over))
    this.onDragEnd()
  }

  private readonly onDragEnd = (): void => {
    this.dragging = undefined
    for (const entry of this.root.querySelectorAll<HTMLElement>('[data-dragging]')) delete entry.dataset.dragging
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (event.target instanceof Node && this.find('.tab-bar-more')?.contains(event.target)) return
    this.setMenuOpen(false)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (!this.menuOpen || event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    this.setMenuOpen(false, 'trigger')
  }
}
