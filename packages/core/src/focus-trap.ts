export interface FocusTrapOptions {
  /** Element, selector, or getter to focus on activation. Pass `false` to leave focus unchanged on activation. */
  initialFocus?: HTMLElement | string | (() => HTMLElement | null | undefined) | false
  /** Restore focus to the previously focused element (or explicit target) when deactivated. Defaults to `true`. */
  restoreFocus?: boolean | HTMLElement | (() => HTMLElement | null | undefined)
  /** Called when Escape is pressed while this trap is the topmost active trap. */
  onEscape?: (event: KeyboardEvent) => void
  /** Allow focus to move outside the container programmatically or by pointer without pulling it back. Defaults to `false`. */
  allowOutsideFocus?: boolean
}

const TABBABLE_SELECTOR =
  'button, input, select, textarea, a[href], area[href], summary, iframe, audio[controls], video[controls], [tabindex], [contenteditable]'

function isHiddenByStyle(node: HTMLElement, boundary: HTMLElement, hasLayout: boolean): boolean {
  if (node.closest('[hidden], [inert]') !== null) return true
  const details = node.closest('details:not([open])')
  if (details && details !== node) {
    const firstSummary = details.querySelector(':scope > summary')
    if (!firstSummary || (node !== firstSummary && !firstSummary.contains(node))) return true
  }
  if (hasLayout && node.getClientRects().length === 0) return true
  const style = getComputedStyle(node)
  if (style.visibility === 'hidden' || style.display === 'none') return true
  let parent = node.parentElement
  while (parent && parent !== boundary) {
    if (getComputedStyle(parent).display === 'none') return true
    parent = parent.parentElement
  }
  return false
}

/** Return all keyboard-tabbable elements inside `container` in Tab order. */
export function tabbableElements(container: HTMLElement): HTMLElement[] {
  const hasLayout = container.getClientRects().length > 0
  const candidates = [...container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter(node => {
    const editable = node.isContentEditable && !node.hasAttribute('tabindex')
    if (node.tabIndex < 0 && !editable) return false
    if (node.matches(':disabled, input[type="hidden"]')) return false
    if (isHiddenByStyle(node, container, hasLayout)) return false
    return true
  })

  // Each named native radio group contributes one tab stop (checked radio, or first enabled radio).
  const groups = new Map<HTMLFormElement | null, Map<string, HTMLInputElement>>()
  for (const node of candidates) {
    if (!(node instanceof HTMLInputElement) || node.type !== 'radio' || !node.name) continue
    let formGroups = groups.get(node.form)
    if (!formGroups) {
      formGroups = new Map()
      groups.set(node.form, formGroups)
    }
    if (!formGroups.has(node.name) || node.checked) {
      formGroups.set(node.name, node)
    }
  }

  return candidates
    .filter(
      node =>
        !(node instanceof HTMLInputElement)
        || node.type !== 'radio'
        || !node.name
        || groups.get(node.form)?.get(node.name) === node,
    )
    .sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity))
}

interface ActiveTrap {
  container: HTMLElement
  readOptions: () => FocusTrapOptions
}

const trapStacks = new WeakMap<Document, ActiveTrap[]>()

function getStack(doc: Document): ActiveTrap[] {
  let stack = trapStacks.get(doc)
  if (!stack) {
    stack = []
    trapStacks.set(doc, stack)
  }
  return stack
}

function resolveElement(
  container: HTMLElement,
  value: HTMLElement | string | (() => HTMLElement | null | undefined) | undefined,
): HTMLElement | undefined {
  if (!value) return undefined
  if (typeof value === 'function') return value() ?? undefined
  if (typeof value === 'string') return container.querySelector<HTMLElement>(value) ?? undefined
  return value
}

/**
 * Trap Tab focus inside a non-modal container and restore focus when released.
 * Supports stacked traps: only the topmost trap intercepts Tab, focusin, and Escape.
 * For native modal dialogs, prefer `<dialog>.showModal()` (which handles modality natively).
 */
export function trapFocus(
  container: HTMLElement,
  options?: FocusTrapOptions | (() => FocusTrapOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const doc = container.ownerDocument || document
  const readOptions = (): FocusTrapOptions => (typeof options === 'function' ? options() : options) ?? {}
  const stack = getStack(doc)
  const entry: ActiveTrap = { container, readOptions }
  stack.push(entry)

  const previousFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : undefined
  const addedTabIndex = !container.hasAttribute('tabindex')
  let active = true

  const isTop = () => active && stack.at(-1) === entry

  const focusFallback = () => {
    if (addedTabIndex && !container.hasAttribute('tabindex')) {
      container.setAttribute('tabindex', '-1')
    }
    container.focus({ preventScroll: true })
  }

  const focusFirst = () => {
    const stops = tabbableElements(container)
    if (stops[0]) stops[0].focus({ preventScroll: true })
    else focusFallback()
  }

  const initialOpts = readOptions()
  if (initialOpts.initialFocus !== false) {
    const preferred = resolveElement(container, initialOpts.initialFocus)
    if (preferred && container.contains(preferred)) {
      preferred.focus({ preventScroll: true })
    } else if (!container.contains(doc.activeElement)) {
      focusFirst()
    }
  }

  const events = new AbortController()
  const { signal } = events

  doc.addEventListener('keydown', event => {
    if (!isTop() || event.defaultPrevented || event.isComposing) return
    const opts = readOptions()

    if (event.key === 'Escape' && opts.onEscape) {
      opts.onEscape(event)
      return
    }

    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return
    const stops = tabbableElements(container)
    const first = stops[0]
    const last = stops.at(-1)
    const current = doc.activeElement

    if (!first || !last) {
      event.preventDefault()
      focusFallback()
      return
    }

    if (!container.contains(current) || current === container) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus({ preventScroll: true })
      return
    }

    if (event.shiftKey && current === first) {
      event.preventDefault()
      last.focus({ preventScroll: true })
    } else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus({ preventScroll: true })
    }
  }, { capture: true, signal })

  doc.addEventListener('focusin', event => {
    if (!isTop()) return
    const opts = readOptions()
    if (opts.allowOutsideFocus) return
    const target = event.target
    if (target instanceof Node && container.contains(target)) return
    focusFirst()
  }, { capture: true, signal })

  return () => {
    if (!active) return
    active = false
    events.abort()
    const index = stack.indexOf(entry)
    if (index !== -1) stack.splice(index, 1)
    if (stack.length === 0) trapStacks.delete(doc)

    if (addedTabIndex && container.getAttribute('tabindex') === '-1') {
      container.removeAttribute('tabindex')
    }

    const opts = readOptions()
    if (opts.restoreFocus === false) return
    const restoreTarget = typeof opts.restoreFocus === 'boolean' || opts.restoreFocus === undefined
      ? previousFocus
      : resolveElement(doc.body, opts.restoreFocus)

    const focusStillRelevant =
      doc.activeElement === doc.body
      || doc.activeElement === null
      || container.contains(doc.activeElement)
      || !doc.activeElement.isConnected

    if (restoreTarget?.isConnected && focusStillRelevant) {
      restoreTarget.focus({ preventScroll: true })
    }
  }
}
