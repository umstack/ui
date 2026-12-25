import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { Announcer } from './announcer.js'
import { inlineArrowStep } from './direction.js'

export type DragMode = 'pointer' | 'keyboard'
export type DragAxis = 'both' | 'x' | 'y'

export interface DragPoint {
  x: number
  y: number
}

export interface DragState {
  dragging: boolean
  mode: DragMode | null
  origin: DragPoint
  current: DragPoint
  delta: DragPoint
}

export interface DragLabels {
  lifted: (item: string) => string
  moved: (item: string, delta: DragPoint) => string
  dropped: (item: string, delta: DragPoint) => string
  cancelled: (item: string) => string
}

export interface DragOptions {
  /** Allowed drag axis. Defaults to `'both'`. */
  axis?: DragAxis
  /** Minimum pointer movement in pixels before drag starts. Defaults to `5`. */
  threshold?: number
  /** Distance moved per arrow key press in keyboard drag mode. Defaults to `16`. */
  keyboardStep?: number
  /** Disables pointer and keyboard dragging. */
  disabled?: boolean
  /** Human-readable name of the dragged item for screen-reader announcements. */
  label?: string
  /** Announce lift, move, drop, and cancel via an assertive live region. Defaults to `true`. */
  announce?: boolean
  /** Override announcement strings for localization. */
  labels?: Partial<DragLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Optional handle selector or element inside the draggable element. */
  handle?: string | HTMLElement | (() => HTMLElement | null | undefined)
  onStart?: (state: DragState, event: PointerEvent | KeyboardEvent) => void
  onMove?: (state: DragState, event: PointerEvent | KeyboardEvent) => void
  onEnd?: (state: DragState, event: PointerEvent | KeyboardEvent) => void
  onCancel?: (state: DragState, event: Event) => void
  onStateChange?: (state: DragState) => void
}

const dragLabels = /* @__PURE__ */ labelTable<DragLabels>(({ t }) => ({
  lifted: item => t('drag.lifted', 'Picked up {item}. Use arrow keys to move, Space or Enter to drop, Escape to cancel.', { item }),
  moved: (item, { x, y }) => t('drag.moved', '{item} moved to {x}, {y}.', { item, x, y }),
  dropped: item => t('drag.dropped', 'Dropped {item}.', { item }),
  cancelled: item => t('drag.cancelled', 'Drag cancelled. {item} returned.', { item }),
}))

const embeddedControls = 'button, input, select, textarea, label, summary, a[href], audio, video, [contenteditable]:not([contenteditable="false"])'

export function initialDragState(): DragState {
  return {
    dragging: false,
    mode: null,
    origin: { x: 0, y: 0 },
    current: { x: 0, y: 0 },
    delta: { x: 0, y: 0 },
  }
}

function clampDelta(dx: number, dy: number, axis: DragAxis): DragPoint {
  return {
    x: axis === 'y' ? 0 : dx,
    y: axis === 'x' ? 0 : dy,
  }
}

function resolveHandle(element: HTMLElement, handle: DragOptions['handle']): HTMLElement | undefined {
  if (!handle) return undefined
  if (typeof handle === 'function') return handle() ?? undefined
  if (typeof handle === 'string') return element.querySelector<HTMLElement>(handle) ?? undefined
  return handle
}

function resolveLabel(element: HTMLElement, { label, i18n }: DragOptions): string {
  if (label) return label
  return element.getAttribute('aria-label') || element.textContent?.trim() || (i18n?.t('drag.unnamed', 'Item') ?? 'Item')
}

/**
 * Enable accessible mouse, touch, and keyboard dragging on `element` with live-region announcements.
 * Mouse/touch drags start after moving past `threshold` px and swallow the trailing click. A finger that starts on
 * the element (or its `handle`) drags instead of scrolling the page.
 * Keyboard users press Space or Enter to lift, arrow keys (RTL-aware) to move, Space or Enter to drop, and Escape to cancel,
 * so the element or its handle must be focusable. Stopping during a drag cancels it.
 */
export function observeDrag(
  element: HTMLElement,
  options?: DragOptions | (() => DragOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const readOptions = (): DragOptions => (typeof options === 'function' ? options() : options) ?? {}
  const events = new AbortController()
  const { signal } = events
  const announcer = new Announcer()

  let state = initialDragState()
  let swallowClick = false
  let swallowSpaceUp = false
  let swallowTimer: ReturnType<typeof setTimeout> | undefined
  let pointerSession: {
    pointerId: number
    startX: number
    startY: number
    started: boolean
    end: AbortController
  } | undefined

  const getLabels = (opts: DragOptions): DragLabels => dragLabels(opts.labels, opts.i18n)

  const say = (opts: DragOptions, message: string) => {
    if (opts.announce === false) return
    announcer.announce(message, 'assertive')
  }

  const setState = (next: DragState, opts: DragOptions) => {
    state = next
    if (next.dragging && next.mode) {
      element.setAttribute('data-dragging', next.mode)
    } else {
      element.removeAttribute('data-dragging')
    }
    opts.onStateChange?.(next)
  }

  const endPointerSession = () => {
    if (!pointerSession) return
    pointerSession.end.abort()
    pointerSession = undefined
  }

  const cancelDrag = (event: Event, opts = readOptions(), announce = true) => {
    endPointerSession()
    if (!state.dragging) return
    const cancelledState: DragState = {
      dragging: false,
      mode: null,
      origin: state.origin,
      current: state.origin,
      delta: { x: 0, y: 0 },
    }
    setState(cancelledState, opts)
    opts.onCancel?.(cancelledState, event)
    if (announce) say(opts, getLabels(opts).cancelled(resolveLabel(element, opts)))
  }

  const matchesHandle = (target: EventTarget | null, opts: DragOptions): boolean => {
    if (!(target instanceof Element)) return false
    const handle = resolveHandle(element, opts.handle)
    if (handle) return handle.contains(target)
    const nestedControl = target.closest(embeddedControls)
    if (nestedControl && nestedControl !== element && element.contains(nestedControl)) return false
    return element.contains(target)
  }

  element.addEventListener('click', event => {
    if (!swallowClick) return
    swallowClick = false
    clearTimeout(swallowTimer)
    event.preventDefault()
    event.stopPropagation()
  }, { capture: true, signal })

  element.addEventListener('dragstart', event => {
    if (pointerSession) event.preventDefault()
  }, { signal })

  // Without this the browser scrolls the page with the finger and cancels the pointer. A listener, unlike
  // `touch-action`, survives a `style` that the owner rewrites while it moves the element.
  element.addEventListener('touchmove', event => {
    if (!pointerSession || !event.cancelable) return
    if (!pointerSession.started) {
      const axis = readOptions().axis ?? 'both'
      const touch = event.touches[0]
      if (touch && axis !== 'both') {
        const dx = Math.abs(touch.clientX - pointerSession.startX)
        const dy = Math.abs(touch.clientY - pointerSession.startY)
        // A finger that moves across the allowed axis scrolls the page.
        if (axis === 'x' ? dy > dx : dx > dy) return
      }
    }
    event.preventDefault()
  }, { passive: false, signal })

  element.addEventListener('pointerdown', event => {
    swallowClick = false
    clearTimeout(swallowTimer)
    const opts = readOptions()
    if (opts.disabled || !event.isPrimary || event.button !== 0 || event.defaultPrevented) return
    if (pointerSession || state.dragging) return
    if (!matchesHandle(event.target, opts)) return

    const end = new AbortController()
    const { pointerId, clientX: startX, clientY: startY } = event
    pointerSession = { pointerId, startX, startY, started: false, end }

    const doc = element.ownerDocument

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (!pointerSession || moveEvent.pointerId !== pointerSession.pointerId) return
      const currentOpts = readOptions()
      if (currentOpts.disabled) {
        cancelDrag(moveEvent, currentOpts)
        return
      }
      const axis = currentOpts.axis ?? 'both'
      const threshold = currentOpts.threshold ?? 5
      const rawDx = moveEvent.clientX - pointerSession.startX
      const rawDy = moveEvent.clientY - pointerSession.startY
      const delta = clampDelta(rawDx, rawDy, axis)

      if (!pointerSession.started) {
        const distance = axis === 'x' ? Math.abs(rawDx) : axis === 'y' ? Math.abs(rawDy) : Math.hypot(rawDx, rawDy)
        if (distance < threshold) return
        pointerSession.started = true
        try { element.setPointerCapture?.(pointerId) } catch { /* pointer may no longer be active */ }
        const startedState: DragState = {
          dragging: true,
          mode: 'pointer',
          origin: { x: pointerSession.startX, y: pointerSession.startY },
          current: { x: moveEvent.clientX, y: moveEvent.clientY },
          delta,
        }
        setState(startedState, currentOpts)
        currentOpts.onStart?.(startedState, moveEvent)
        say(currentOpts, getLabels(currentOpts).lifted(resolveLabel(element, currentOpts)))
        return
      }

      const movedState: DragState = {
        dragging: true,
        mode: 'pointer',
        origin: state.origin,
        current: { x: moveEvent.clientX, y: moveEvent.clientY },
        delta,
      }
      setState(movedState, currentOpts)
      currentOpts.onMove?.(movedState, moveEvent)
    }

    const onPointerUp = (upEvent: PointerEvent) => {
      if (!pointerSession || upEvent.pointerId !== pointerSession.pointerId) return
      const wasStarted = pointerSession.started
      endPointerSession()
      if (!wasStarted) return
      swallowClick = true
      swallowTimer = setTimeout(() => { swallowClick = false }, 0)
      const currentOpts = readOptions()
      const axis = currentOpts.axis ?? 'both'
      const delta = clampDelta(upEvent.clientX - state.origin.x, upEvent.clientY - state.origin.y, axis)
      const endedState: DragState = {
        dragging: false,
        mode: null,
        origin: state.origin,
        current: { x: upEvent.clientX, y: upEvent.clientY },
        delta,
      }
      setState(endedState, currentOpts)
      currentOpts.onEnd?.(endedState, upEvent)
      say(currentOpts, getLabels(currentOpts).dropped(resolveLabel(element, currentOpts), delta))
    }

    const onPointerCancel = (cancelEvent: PointerEvent) => {
      if (!pointerSession || cancelEvent.pointerId !== pointerSession.pointerId) return
      cancelDrag(cancelEvent)
    }

    doc.addEventListener('pointermove', onPointerMove, { signal: end.signal })
    doc.addEventListener('pointerup', onPointerUp, { signal: end.signal })
    doc.addEventListener('pointercancel', onPointerCancel, { signal: end.signal })
    // A mouse drag must not select the text it passes over.
    doc.addEventListener('selectstart', selectEvent => {
      if (pointerSession?.started) selectEvent.preventDefault()
    }, { signal: end.signal })
    doc.addEventListener('keydown', keyEvent => {
      if (keyEvent.key !== 'Escape' || !pointerSession?.started) return
      keyEvent.preventDefault()
      keyEvent.stopPropagation()
      cancelDrag(keyEvent)
    }, { capture: true, signal: end.signal })
  }, { signal })

  // Firefox activates a button on Space keyup even when keydown was prevented.
  element.addEventListener('keyup', event => {
    if (event.key !== ' ' || !swallowSpaceUp) return
    swallowSpaceUp = false
    event.preventDefault()
  }, { signal })

  element.addEventListener('keydown', event => {
    swallowSpaceUp = false
    const opts = readOptions()
    if (opts.disabled || event.defaultPrevented || event.isComposing || pointerSession?.started) return
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (!matchesHandle(event.target, opts)) return

    if (event.key === 'Enter' || event.key === ' ') {
      if (event.shiftKey) return
      event.preventDefault()
      if (event.key === ' ') swallowSpaceUp = true
      if (event.repeat) return
      if (state.dragging && state.mode === 'keyboard') {
        const droppedState: DragState = {
          dragging: false,
          mode: null,
          origin: state.origin,
          current: state.current,
          delta: state.delta,
        }
        setState(droppedState, opts)
        opts.onEnd?.(droppedState, event)
        say(opts, getLabels(opts).dropped(resolveLabel(element, opts), droppedState.delta))
      } else if (!state.dragging) {
        const liftedState: DragState = {
          dragging: true,
          mode: 'keyboard',
          origin: { x: 0, y: 0 },
          current: { x: 0, y: 0 },
          delta: { x: 0, y: 0 },
        }
        setState(liftedState, opts)
        opts.onStart?.(liftedState, event)
        say(opts, getLabels(opts).lifted(resolveLabel(element, opts)))
      }
      return
    }

    if (!state.dragging || state.mode !== 'keyboard') return

    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancelDrag(event, opts)
      return
    }

    const axis = opts.axis ?? 'both'
    const baseStep = opts.keyboardStep ?? 16
    const step = event.shiftKey ? baseStep * 4 : baseStep

    let dx = 0
    let dy = 0
    if (axis === 'both' || axis === 'x') {
      const inline = inlineArrowStep(event.key, element)
      if (inline !== undefined) dx = inline * step
    }
    if (axis === 'both' || axis === 'y') {
      if (event.key === 'ArrowDown') dy = step
      else if (event.key === 'ArrowUp') dy = -step
    }

    if (dx === 0 && dy === 0) return
    event.preventDefault()
    const nextDelta = { x: state.delta.x + dx, y: state.delta.y + dy }
    const movedState: DragState = {
      dragging: true,
      mode: 'keyboard',
      origin: state.origin,
      current: { x: state.origin.x + nextDelta.x, y: state.origin.y + nextDelta.y },
      delta: nextDelta,
    }
    setState(movedState, opts)
    opts.onMove?.(movedState, event)
    say(opts, getLabels(opts).moved(resolveLabel(element, opts), nextDelta))
  }, { signal })

  element.addEventListener('focusout', event => {
    if (!state.dragging || state.mode !== 'keyboard') return
    const target = event.target as Element
    queueMicrotask(() => {
      if (signal.aborted || !state.dragging || state.mode !== 'keyboard') return
      const active = element.ownerDocument.activeElement
      if (target.isConnected && active !== target && !element.contains(active)) {
        cancelDrag(event)
      }
    })
  }, { signal })

  return () => {
    events.abort()
    // The owner may keep the state of an element that goes away in the middle of a drag.
    cancelDrag(new Event('cancel'), readOptions(), false)
    clearTimeout(swallowTimer)
    element.removeAttribute('data-dragging')
    announcer.dispose()
  }
}
