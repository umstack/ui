import { inlineArrowStep } from './direction.js'
import { isEditable } from './editable.js'
import { isHiddenFromFocus } from './tab-stops.js'

export type RovingFocusOrientation = 'horizontal' | 'vertical' | 'both'

export interface RovingFocusOptions {
  /** Allowed arrow-key axes. Defaults to `'both'`. */
  orientation?: RovingFocusOrientation
  /** Wrap from the last item back to the first and vice versa. Defaults to `true`. */
  loop?: boolean
  /** CSS selector for roving items inside the container. Defaults to `[data-roving-item]` if present, otherwise interactive controls. */
  selector?: string
  /** Column count for 2D grid navigation when `orientation` is `'both'`. ArrowUp/ArrowDown stay in their column. */
  columns?: number
  /** Disables arrow-key handling while keeping the tab stop intact. */
  disabled?: boolean
  /** Called when the tab stop moves to another item, by the user or because the previous item went away. */
  onActiveChange?: (element: HTMLElement, index: number) => void
}

const DEFAULT_ITEM_SELECTOR = 'button, a[href], [role="tab"], [role="menuitem"], [role="option"], [role="radio"], [role="gridcell"]'
const CURRENT_ITEM_SELECTOR = '[tabindex="0"], [aria-selected="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"])'

function isItemDisabled(element: HTMLElement, hasLayout: boolean): boolean {
  if (element.matches(':disabled, [aria-disabled="true"]')) return true
  if (element.hasAttribute('data-disabled') && element.dataset.disabled !== 'false') return true
  return isHiddenFromFocus(element, hasLayout)
}

function collectItems(root: HTMLElement, selector?: string): HTMLElement[] {
  const effectiveSelector = selector ?? (root.querySelector('[data-roving-item]') ? '[data-roving-item]' : DEFAULT_ITEM_SELECTOR)
  return [...root.querySelectorAll<HTMLElement>(effectiveSelector)]
    .filter(node => node.parentElement?.closest('[data-um-roving-root]') === root)
}

/**
 * Compute the next enabled item index for a roving-focus step, skipping disabled items.
 * A step larger than one moves by rows of that many columns and stays in its column.
 * Returns `-1` when no enabled item exists.
 */
export function rovingFocusNextIndex(
  count: number,
  currentIndex: number,
  step: number,
  isDisabled: (index: number) => boolean,
  loop = true,
): number {
  if (count <= 0) return -1
  if (step === 0) return currentIndex >= 0 && currentIndex < count && !isDisabled(currentIndex) ? currentIndex : -1
  const columns = Math.abs(step)
  // The last row of a grid may be short, so a wrap goes to the last row that has this column.
  const first = columns > 1 ? currentIndex % columns : 0
  const last = first + Math.floor((count - 1 - first) / columns) * columns
  let index = currentIndex
  for (let tried = 0; tried < count; tried++) {
    index += step
    if (index < 0 || index >= count) {
      if (!loop) return -1
      index = step > 0 ? first : last
    }
    if (!isDisabled(index)) return index
  }
  return -1
}

/**
 * Manage roving tabindex inside `root` so the whole group takes one Tab stop
 * while arrow keys, Home, and End move focus between enabled items.
 * The first Tab stop is the item that is already selected, checked, or current, otherwise the first enabled one.
 * Respects RTL inline direction, both axes (including 2D grids), and dynamic DOM updates.
 */
export function observeRovingFocus(
  root: HTMLElement,
  options?: RovingFocusOptions | (() => RovingFocusOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const readOptions = (): RovingFocusOptions => (typeof options === 'function' ? options() : options) ?? {}
  const events = new AbortController()
  const { signal } = events
  root.setAttribute('data-um-roving-root', '')

  /** Every item whose `tabindex` this group owns, with the value to give back. */
  const managed = new Map<HTMLElement, string | null>()
  let activeItem: HTMLElement | undefined
  let lastIndex = -1
  let focusInside = root.contains(document.activeElement)

  const giveBack = (item: HTMLElement, tabIndex: string | null) => {
    managed.delete(item)
    if (tabIndex === null) item.removeAttribute('tabindex')
    else item.setAttribute('tabindex', tabIndex)
  }

  const setActive = (items: HTMLElement[], next: HTMLElement | undefined) => {
    activeItem = next
    if (next) lastIndex = items.indexOf(next)
    const current = new Set(items)
    for (const [item, tabIndex] of managed) {
      if (!current.has(item)) giveBack(item, tabIndex)
    }
    for (const item of items) {
      if (!managed.has(item)) managed.set(item, item.getAttribute('tabindex'))
      const tabIndex = item === next ? '0' : '-1'
      if (item.getAttribute('tabindex') !== tabIndex) item.setAttribute('tabindex', tabIndex)
    }
  }

  const sync = () => {
    const opts = readOptions()
    const items = collectItems(root, opts.selector)
    const hasLayout = root.getClientRects().length > 0
    const enabled = items.filter(item => !isItemDisabled(item, hasLayout))
    const previous = activeItem
    let next = enabled.find(item => item === previous)
    if (!next && previous) next = enabled.find(item => items.indexOf(item) >= lastIndex) ?? enabled.at(-1)
    next ??= enabled.find(item => item === document.activeElement)
      ?? enabled.find(item => item.matches(CURRENT_ITEM_SELECTOR))
      ?? enabled[0]
    setActive(items, next)
    if (!previous || !next || next === previous) return

    const focused = document.activeElement
    if (focusInside && (!focused || focused === previous || focused === document.body)) {
      next.focus({ preventScroll: true })
    }
    opts.onActiveChange?.(next, lastIndex)
  }

  root.addEventListener('focusin', event => {
    focusInside = true
    const target = event.target
    if (!(target instanceof HTMLElement) || target === activeItem) return
    const opts = readOptions()
    const items = collectItems(root, opts.selector)
    if (!items.includes(target)) return
    setActive(items, target)
    opts.onActiveChange?.(target, lastIndex)
  }, { signal })

  root.addEventListener('focusout', event => {
    const target = event.target
    // A browser may also blur an item because it was removed or disabled. Then the next item takes focus.
    queueMicrotask(() => {
      if (root.contains(document.activeElement)) return
      if (target instanceof HTMLElement && target.isConnected && !target.matches(':disabled')) focusInside = false
    })
  }, { signal })

  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const opts = readOptions()
    if (opts.disabled || isEditable(event)) return
    const items = collectItems(root, opts.selector)
    const currentIndex = items.findIndex(item => item === event.target)
    if (currentIndex === -1) return

    const orientation = opts.orientation ?? 'both'
    const hasLayout = root.getClientRects().length > 0
    const isDisabled = (index: number) => isItemDisabled(items[index]!, hasLayout)

    let from = currentIndex
    let step: number | undefined
    if (event.key === 'Home') [from, step] = [-1, 1]
    else if (event.key === 'End') [from, step] = [items.length, -1]
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const row = orientation === 'both' ? Math.max(1, Math.floor(opts.columns ?? 1)) : 1
      if (orientation !== 'horizontal') step = event.key === 'ArrowDown' ? row : -row
    } else if (orientation !== 'vertical') step = inlineArrowStep(event.key, root)
    if (step === undefined) return

    event.preventDefault()
    const nextIndex = rovingFocusNextIndex(items.length, from, step, isDisabled, opts.loop)
    // The focusin listener moves the tab stop, the same way as a click or a script does.
    items[nextIndex]?.focus()
  }, { signal })

  const observer = new MutationObserver(sync)
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['disabled', 'aria-disabled', 'data-disabled', 'hidden', 'inert', 'data-roving-item'],
  })

  sync()

  return () => {
    events.abort()
    observer.disconnect()
    for (const [item, tabIndex] of managed) giveBack(item, tabIndex)
    root.removeAttribute('data-um-roving-root')
  }
}
