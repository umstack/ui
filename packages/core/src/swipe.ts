export type SwipeDirection = 'left' | 'right' | 'up' | 'down'
export type SwipeAxis = 'horizontal' | 'vertical' | 'both'

export interface SwipeDetail {
  direction: SwipeDirection
  deltaX: number
  deltaY: number
  distance: number
  velocity: number
  duration: number
  pointerType: string
  event: PointerEvent
}

export interface SwipeMoveDetail {
  deltaX: number
  deltaY: number
  direction: SwipeDirection | null
  event: PointerEvent
}

export interface SwipeOptions {
  /** Allowed swipe axis. Defaults to `'horizontal'` so vertical page scroll stays uninterrupted. */
  axis?: SwipeAxis
  /** Minimum distance in pixels along the swipe axis to fire `onSwipe`. Defaults to `40`. */
  threshold?: number
  /** Primary-to-cross axis ratio required to commit a swipe. Defaults to `1.2`. */
  restraint?: number
  /** Maximum swipe duration in milliseconds. Defaults to `1000`. */
  maxDuration?: number
  /** Minimum velocity in px/ms (optional). Defaults to `0`. */
  minVelocity?: number
  /** Disables swipe detection. */
  disabled?: boolean
  onSwipe?: (detail: SwipeDetail) => void
  onSwipeStart?: (event: PointerEvent) => void
  onSwipeMove?: (detail: SwipeMoveDetail) => void
  onSwipeCancel?: () => void
}

const SLOP_PX = 10
const SLIDER_SELECTOR = 'input[type="range"], [role="slider"]'

function canAncestorScroll(target: EventTarget | null, boundary: HTMLElement, dx: number, dy: number): boolean {
  let node = target instanceof Element ? target : null
  while (node && node !== boundary) {
    if (Math.abs(dx) > Math.abs(dy)) {
      const style = getComputedStyle(node)
      const scrollableX = (style.overflowX === 'auto' || style.overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 1
      if (scrollableX) {
        // rtl: dx is a physical horizontal pointer delta; check remaining scroll room in that physical direction.
        const pos = Math.abs(node.scrollLeft) // rtl: abs handles negative RTL scrollLeft
        const max = node.scrollWidth - node.clientWidth
        if (dx < 0 && pos < max - 1) return true
        if (dx > 0 && pos > 1) return true
      }
    } else {
      const style = getComputedStyle(node)
      const scrollableY = (style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1
      if (scrollableY) {
        if (dy < 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true
        if (dy > 0 && node.scrollTop > 1) return true
      }
    }
    node = node.parentElement
  }
  return false
}

function resolveDirection(dx: number, dy: number, axis: SwipeAxis, restraint: number): SwipeDirection | null {
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)
  if (axis === 'horizontal') {
    return absX >= absY * restraint && absX > 0 ? (dx > 0 ? 'right' : 'left') : null
  }
  if (axis === 'vertical') {
    return absY >= absX * restraint && absY > 0 ? (dy > 0 ? 'down' : 'up') : null
  }
  if (absX >= absY * restraint && absX > 0) return dx > 0 ? 'right' : 'left'
  if (absY >= absX * restraint && absY > 0) return dy > 0 ? 'down' : 'up'
  return null
}

/**
 * Detect swipe direction using passive pointer listeners without breaking native scroll.
 * Yields immediately when pointer motion locks onto the orthogonal scroll axis or a scrollable child.
 */
export function observeSwipe(
  element: HTMLElement,
  options?: SwipeOptions | (() => SwipeOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const readOptions = (): SwipeOptions => (typeof options === 'function' ? options() : options) ?? {}
  const events = new AbortController()
  const { signal } = events

  let session: {
    pointerId: number
    pointerType: string
    target: EventTarget | null
    startX: number
    startY: number
    startTime: number
    locked: 'swipe' | 'scroll' | null
    end: AbortController
  } | undefined

  const endSession = () => {
    if (!session) return
    session.end.abort()
    session = undefined
  }

  element.addEventListener('pointerdown', event => {
    const opts = readOptions()
    if (opts.disabled || !event.isPrimary || event.defaultPrevented || session) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target instanceof Element && event.target.closest(SLIDER_SELECTOR)) return

    const end = new AbortController()
    session = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      target: event.target,
      startX: event.clientX,
      startY: event.clientY,
      startTime: event.timeStamp || Date.now(),
      locked: null,
      end,
    }
    opts.onSwipeStart?.(event)

    const doc = element.ownerDocument || document

    doc.addEventListener('pointermove', moveEvent => {
      if (!session || moveEvent.pointerId !== session.pointerId) return
      const currentOpts = readOptions()
      if (currentOpts.disabled) {
        endSession()
        currentOpts.onSwipeCancel?.()
        return
      }
      const dx = moveEvent.clientX - session.startX
      const dy = moveEvent.clientY - session.startY
      const axis = currentOpts.axis ?? 'horizontal'
      const restraint = currentOpts.restraint ?? 1.2

      if (session.locked === null && Math.hypot(dx, dy) >= SLOP_PX) {
        const orthogonalScroll =
          (axis === 'horizontal' && Math.abs(dy) >= Math.abs(dx))
          || (axis === 'vertical' && Math.abs(dx) >= Math.abs(dy))
        if (orthogonalScroll || canAncestorScroll(session.target, element, dx, dy)) {
          session.locked = 'scroll'
          endSession()
          currentOpts.onSwipeCancel?.()
          return
        }
        session.locked = 'swipe'
      }

      if (session.locked === 'swipe') {
        currentOpts.onSwipeMove?.({
          deltaX: dx,
          deltaY: dy,
          direction: resolveDirection(dx, dy, axis, restraint),
          event: moveEvent,
        })
      }
    }, { passive: true, signal: end.signal })

    doc.addEventListener('pointerup', upEvent => {
      if (!session || upEvent.pointerId !== session.pointerId) return
      const current = session
      endSession()
      const currentOpts = readOptions()
      if (currentOpts.disabled || current.locked === 'scroll') return

      const dx = upEvent.clientX - current.startX
      const dy = upEvent.clientY - current.startY
      const axis = currentOpts.axis ?? 'horizontal'
      const threshold = currentOpts.threshold ?? 40
      const restraint = currentOpts.restraint ?? 1.2
      const maxDuration = currentOpts.maxDuration ?? 1000
      const minVelocity = currentOpts.minVelocity ?? 0
      const duration = Math.max(1, (upEvent.timeStamp || Date.now()) - current.startTime)

      const direction = resolveDirection(dx, dy, axis, restraint)
      const distance = direction === 'left' || direction === 'right' ? Math.abs(dx) : Math.abs(dy)
      const velocity = distance / duration

      if (
        direction
        && distance >= threshold
        && duration <= maxDuration
        && velocity >= minVelocity
        && !canAncestorScroll(current.target, element, dx, dy)
      ) {
        currentOpts.onSwipe?.({
          direction,
          deltaX: dx,
          deltaY: dy,
          distance,
          velocity,
          duration,
          pointerType: current.pointerType,
          event: upEvent,
        })
      } else {
        currentOpts.onSwipeCancel?.()
      }
    }, { passive: true, signal: end.signal })

    doc.addEventListener('pointercancel', cancelEvent => {
      if (!session || cancelEvent.pointerId !== session.pointerId) return
      endSession()
      readOptions().onSwipeCancel?.()
    }, { passive: true, signal: end.signal })
  }, { passive: true, signal })

  return () => {
    endSession()
    events.abort()
  }
}
