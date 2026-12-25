import { inlineArrowStep } from './direction.js'

export type RovingFocusOrientation = 'horizontal' | 'vertical' | 'both'

export interface RovingFocusOptions {
  /** Allowed arrow-key axes. Defaults to `'both'`. */
  orientation?: RovingFocusOrientation
  /** Wrap from the last item back to the first and vice versa. Defaults to `true`. */
  loop?: boolean
  /** CSS selector for roving items inside the container. Defaults to `[data-roving-item]` if present, otherwise interactive controls. */
  selector?: string
  /** Column count for 2D grid navigation when `orientation` is `'both'`. ArrowUp/ArrowDown jump by `columns`. */
  columns?: number
  /** Disables arrow-key handling while keeping the tab stop intact. */
  disabled?: boolean
  /** Called whenever the active tab-stop element changes. */
  onActiveChange?: (element: HTMLElement, index: number) => void
}

const DEFAULT_ITEM_SELECTOR = 'button, a[href], [role="tab"], [role="menuitem"], [role="option"], [role="radio"], [role="gridcell"]'

function isItemDisabled(element: HTMLElement): boolean {
  if (element.hasAttribute('disabled')) return true
  if (element.getAttribute('aria-disabled') === 'true') return true
  if (element.hasAttribute('data-disabled') && element.dataset.disabled !== 'false') return true
  if (element.hidden || element.closest('[hidden], [inert]') !== null) return true
  return false
}

function isTextEditable(target: Element): boolean {
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'].includes(target.type)
  }
  return target instanceof HTMLElement && target.isContentEditable
}

function collectItems(root: HTMLElement, selector?: string): HTMLElement[] {
  const effectiveSelector = selector ?? (root.querySelector('[data-roving-item]') ? '[data-roving-item]' : DEFAULT_ITEM_SELECTOR)
  const nodes = [...root.querySelectorAll<HTMLElement>(effectiveSelector)]
  return nodes.filter(node => node.closest('[data-um-roving-root]') === root)
}

/**
 * Compute the next enabled item index for a roving-focus step, skipping disabled items.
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
  const direction = step > 0 ? 1 : -1
  const magnitude = Math.abs(step)
  let index = currentIndex

  if (magnitude > 1) {
    const target = index + step
    if (target >= 0 && target < count) {
      if (!isDisabled(target)) return target
      index = target
    } else if (!loop) {
      return -1
    } else {
      const wrapped = ((target % count) + count) % count
      if (!isDisabled(wrapped)) return wrapped
      index = wrapped
    }
  }

  for (let tried = 0; tried < count; tried++) {
    index += direction
    if (index < 0 || index >= count) {
      if (!loop) return -1
      index = ((index % count) + count) % count
    }
    if (!isDisabled(index)) return index
  }
  return -1
}

/**
 * Manage roving tabindex inside `root` so the whole group takes one Tab stop
 * while arrow keys, Home, and End move focus between enabled items.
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
  const hadRootAttr = root.hasAttribute('data-um-roving-root')
  root.setAttribute('data-um-roving-root', '')

  let activeItem: HTMLElement | undefined
  let lastIndex = -1
  let focusInside = root.contains(document.activeElement)

  const sync = (notify = false) => {
    const opts = readOptions()
    const items = collectItems(root, opts.selector)
    const disabledFlags = items.map(isItemDisabled)
    const enabledIndices: number[] = []
    for (let i = 0; i < items.length; i++) {
      if (!disabledFlags[i]) enabledIndices.push(i)
    }

    const previous = activeItem
    let nextActive: HTMLElement | undefined
    let nextIndex = -1

    if (activeItem && items.includes(activeItem) && !isItemDisabled(activeItem)) {
      nextActive = activeItem
      nextIndex = items.indexOf(activeItem)
    } else if (enabledIndices.length > 0) {
      const fallback = lastIndex >= 0
        ? enabledIndices.find(i => i >= lastIndex) ?? enabledIndices.at(-1)!
        : enabledIndices[0]!
      nextActive = items[fallback]
      nextIndex = fallback
    }

    for (const item of items) {
      const targetTabIndex = item === nextActive ? '0' : '-1'
      if (item.getAttribute('tabindex') !== targetTabIndex) {
        item.setAttribute('tabindex', targetTabIndex)
      }
    }

    activeItem = nextActive
    if (nextIndex >= 0) lastIndex = nextIndex

    if (notify && nextActive && nextActive !== previous) {
      opts.onActiveChange?.(nextActive, nextIndex)
    }

    if (
      focusInside
      && nextActive
      && previous
      && previous !== nextActive
      && (!previous.isConnected || isItemDisabled(previous))
      && (!root.contains(document.activeElement) || document.activeElement === previous)
    ) {
      nextActive.focus({ preventScroll: true })
    }
  }

  const moveTo = (items: HTMLElement[], targetIndex: number, opts: RovingFocusOptions) => {
    const next = items[targetIndex]
    if (!next) return
    const previous = activeItem
    activeItem = next
    lastIndex = targetIndex
    for (const item of items) {
      const targetTabIndex = item === next ? '0' : '-1'
      if (item.getAttribute('tabindex') !== targetTabIndex) {
        item.setAttribute('tabindex', targetTabIndex)
      }
    }
    next.focus()
    if (next !== previous) {
      opts.onActiveChange?.(next, targetIndex)
    }
  }

  root.addEventListener('focusin', event => {
    focusInside = true
    const target = event.target instanceof HTMLElement ? event.target : null
    if (!target) return
    const opts = readOptions()
    const items = collectItems(root, opts.selector)
    const index = items.indexOf(target)
    if (index === -1 || isItemDisabled(target)) return
    const previous = activeItem
    activeItem = target
    lastIndex = index
    for (const item of items) {
      const desired = item === target ? '0' : '-1'
      if (item.getAttribute('tabindex') !== desired) item.setAttribute('tabindex', desired)
    }
    if (target !== previous) {
      opts.onActiveChange?.(target, index)
    }
  }, { signal })

  root.addEventListener('focusout', event => {
    if (!(event.relatedTarget instanceof Node) || !root.contains(event.relatedTarget)) {
      focusInside = false
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    const opts = readOptions()
    if (opts.disabled || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const target = event.target instanceof HTMLElement ? event.target : null
    if (!target) return

    const items = collectItems(root, opts.selector)
    const currentIndex = items.indexOf(target)
    if (currentIndex === -1) return
    if (isTextEditable(target)) return

    const orientation = opts.orientation ?? 'both'
    const loop = opts.loop ?? true
    const columns = opts.columns && opts.columns > 1 ? Math.floor(opts.columns) : 1
    const isDisabled = (i: number) => isItemDisabled(items[i]!)

    let nextIndex = -1
    if (event.key === 'Home') {
      nextIndex = items.findIndex((_, i) => !isDisabled(i))
    } else if (event.key === 'End') {
      for (let i = items.length - 1; i >= 0; i--) {
        if (!isDisabled(i)) {
          nextIndex = i
          break
        }
      }
    } else {
      let step = 0
      if (orientation === 'horizontal' || orientation === 'both') {
        const inline = inlineArrowStep(event.key, root)
        if (inline !== undefined) step = inline
      }
      if (step === 0 && (orientation === 'vertical' || orientation === 'both')) {
        if (event.key === 'ArrowDown') step = orientation === 'both' ? columns : 1
        else if (event.key === 'ArrowUp') step = orientation === 'both' ? -columns : -1
      }
      if (step === 0) return
      nextIndex = rovingFocusNextIndex(items.length, currentIndex, step, isDisabled, loop)
    }

    event.preventDefault()
    if (nextIndex !== -1 && nextIndex !== currentIndex) {
      moveTo(items, nextIndex, opts)
    }
  }, { signal })

  const observer = new MutationObserver(() => sync(false))
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['disabled', 'aria-disabled', 'data-disabled', 'hidden', 'inert', 'data-roving-item'],
  })

  sync(false)

  return () => {
    events.abort()
    observer.disconnect()
    if (!hadRootAttr) root.removeAttribute('data-um-roving-root')
  }
}
