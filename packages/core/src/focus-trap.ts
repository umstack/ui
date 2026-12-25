import { tabbableElements } from './tab-stops.js'

export interface FocusTrapOptions {
  /** Element, selector, or getter to focus on activation. Pass `false` to leave focus unchanged on activation. */
  initialFocus?: HTMLElement | string | (() => HTMLElement | null | undefined) | false
  /** Restore focus to the previously focused element (or explicit target) when deactivated. Defaults to `true`. */
  restoreFocus?: boolean | HTMLElement | (() => HTMLElement | null | undefined)
  /**
   * Called when Escape is pressed while this trap is the topmost active trap. Content of the trap can keep an
   * Escape for itself with `preventDefault()` or `stopPropagation()`.
   */
  onEscape?: (event: KeyboardEvent) => void
  /** Allow focus to move outside the container programmatically or by pointer without pulling it back. Defaults to `false`. */
  allowOutsideFocus?: boolean
}

interface ActiveTrap {
  container: HTMLElement
  /** Where focus returns, best first. A trap that closes under this one adds its own target. */
  returnTargets: HTMLElement[]
}

const trapStacks = new WeakMap<Document, ActiveTrap[]>()

function resolveElement(
  container: HTMLElement,
  value: HTMLElement | string | (() => HTMLElement | null | undefined) | undefined,
): HTMLElement | undefined {
  if (typeof value === 'function') return value() ?? undefined
  if (typeof value === 'string') return container.querySelector<HTMLElement>(value) ?? undefined
  return value
}

/** A native modal dialog above the trap makes the trap inert and handles Tab and Escape itself. */
function isBehindModal(container: HTMLElement): boolean {
  return [...container.ownerDocument.querySelectorAll('dialog[open]')].some(dialog =>
    !dialog.contains(container) && (dialog.getAttribute('aria-modal') === 'true' || dialog.matches(':modal')))
}

/**
 * Trap Tab focus inside a non-modal container and restore focus when released.
 * Traps stack and may be released in any order: only the topmost one handles Tab, outside focus, and Escape.
 * For native modal dialogs, prefer `<dialog>.showModal()` (which handles modality natively).
 */
export function trapFocus(
  container: HTMLElement,
  options?: FocusTrapOptions | (() => FocusTrapOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const doc = container.ownerDocument
  const readOptions = (): FocusTrapOptions => (typeof options === 'function' ? options() : options) ?? {}
  let stack = trapStacks.get(doc)
  if (!stack) trapStacks.set(doc, stack = [])
  const traps = stack
  const entry: ActiveTrap = {
    container,
    returnTargets: doc.activeElement instanceof HTMLElement ? [doc.activeElement] : [],
  }
  traps.push(entry)

  const addedTabIndex = !container.hasAttribute('tabindex')
  let lastFocused: HTMLElement | undefined

  const inControl = () => traps.at(-1) === entry && !isBehindModal(container)

  const focusEdge = (edge: 'first' | 'last', focusOptions?: FocusOptions) => {
    const stop = tabbableElements(container).at(edge === 'first' ? 0 : -1)
    if (!stop && addedTabIndex) container.setAttribute('tabindex', '-1')
    ;(stop ?? container).focus(focusOptions)
  }

  const events = new AbortController()
  const { signal } = events

  // Bubble phase: a widget inside the trap handles its own Tab or Escape first.
  doc.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return
    if (event.key !== 'Escape' && event.key !== 'Tab' || !inControl()) return

    if (event.key === 'Escape') {
      const { onEscape } = readOptions()
      if (!onEscape) return
      event.preventDefault()
      onEscape(event)
      return
    }

    if (event.altKey || event.ctrlKey || event.metaKey) return
    const stops = tabbableElements(container)
    const current = doc.activeElement
    const edge = event.shiftKey ? stops[0] : stops.at(-1)
    if (edge && current !== edge && current !== container && container.contains(current)) return
    event.preventDefault()
    focusEdge(event.shiftKey ? 'last' : 'first')
  }, { signal })

  doc.addEventListener('focusin', event => {
    const target = event.target
    if (target instanceof HTMLElement && container.contains(target)) {
      lastFocused = target
      return
    }
    if (!inControl() || readOptions().allowOutsideFocus) return
    if (lastFocused?.isConnected) lastFocused.focus({ preventScroll: true })
    if (!container.contains(doc.activeElement)) focusEdge('first', { preventScroll: true })
  }, { capture: true, signal })

  const { initialFocus } = readOptions()
  if (initialFocus !== false) {
    const preferred = resolveElement(container, initialFocus)
    if (preferred && container.contains(preferred)) preferred.focus({ preventScroll: true })
    else if (!container.contains(doc.activeElement)) focusEdge('first', { preventScroll: true })
  }

  return () => {
    const index = traps.indexOf(entry)
    if (index === -1) return
    events.abort()
    traps.splice(index, 1)

    const focused = doc.activeElement
    const { restoreFocus } = readOptions()
    if (restoreFocus !== false) {
      const targets = restoreFocus === undefined || restoreFocus === true
        ? entry.returnTargets
        : [resolveElement(doc.body, restoreFocus)].filter(target => target !== undefined)

      if (index < traps.length) {
        // A newer trap still holds focus. It returns focus for both if its own target went away with this one.
        traps[index]!.returnTargets.push(...targets)
      } else if (!focused || focused === doc.body || container.contains(focused)) {
        for (const target of targets) {
          if (!target.isConnected) continue
          target.focus({ preventScroll: true })
          if (doc.activeElement === target) break
        }
      }
    }

    if (addedTabIndex && container.getAttribute('tabindex') === '-1') container.removeAttribute('tabindex')
  }
}
