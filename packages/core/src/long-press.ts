export type LongPressSource = 'pointer' | 'keyboard'
export type LongPressCancelReason = 'move' | 'up' | 'cancel' | 'blur' | 'escape' | 'disabled' | 'dispose'

export interface LongPressEvent {
  source: LongPressSource
  event: PointerEvent | KeyboardEvent
}

export interface LongPressCancelEvent {
  source: LongPressSource
  reason: LongPressCancelReason
  event?: Event
}

export interface LongPressOptions {
  /** Hold duration in milliseconds before firing `onLongPress`. Defaults to `500`. */
  delay?: number
  /** Maximum pointer travel in pixels before cancelling (prevents firing while scrolling). Defaults to `10`. */
  threshold?: number
  /** Disables both pointer and keyboard long-press detection. */
  disabled?: boolean
  /** Enable keyboard hold activation (Space / Enter by default). Defaults to `true`. */
  keyboard?: boolean
  /** Keys that activate long press when held for `delay` ms. Defaults to `['Enter', ' ']`. */
  keys?: readonly string[]
  onStart?: (detail: LongPressEvent) => void
  onLongPress?: (detail: LongPressEvent) => void
  onCancel?: (detail: LongPressCancelEvent) => void
  onPressingChange?: (pressing: boolean) => void
}

const DEFAULT_KEYS: readonly string[] = ['Enter', ' ']

/**
 * Detect a sustained press via mouse, touch, pen, or keyboard (holding Space or Enter).
 * Cancels if the pointer moves past `threshold` px, is released early, blurs, or Escape is pressed.
 * Swallows the trailing click and touch context menu after a completed long press.
 */
export function observeLongPress(
  element: HTMLElement,
  options?: LongPressOptions | (() => LongPressOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const readOptions = (): LongPressOptions => (typeof options === 'function' ? options() : options) ?? {}
  const events = new AbortController()
  const { signal } = events

  let pressing = false
  let swallowClick = false
  let swallowContextMenu = false
  let swallowTimer: ReturnType<typeof setTimeout> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let activeSession: {
    source: LongPressSource
    pointerId?: number
    key?: string
    startX: number
    startY: number
    end: AbortController
  } | undefined

  const setPressing = (next: boolean, opts = readOptions()) => {
    if (pressing === next) return
    pressing = next
    if (next) element.setAttribute('data-long-pressing', 'true')
    else element.removeAttribute('data-long-pressing')
    opts.onPressingChange?.(next)
  }

  const clearPending = () => {
    clearTimeout(timer)
    timer = undefined
    if (activeSession) {
      activeSession.end.abort()
      activeSession = undefined
    }
  }

  const cancel = (reason: LongPressCancelReason, event?: Event) => {
    const session = activeSession
    if (!session) return
    clearPending()
    const opts = readOptions()
    setPressing(false, opts)
    opts.onCancel?.({ source: session.source, reason, event })
  }

  const complete = (detail: LongPressEvent) => {
    clearPending()
    const opts = readOptions()
    setPressing(false, opts)
    swallowClick = true
    swallowContextMenu = detail.source === 'pointer'
    clearTimeout(swallowTimer)
    swallowTimer = setTimeout(() => {
      swallowClick = false
      swallowContextMenu = false
    }, 0)
    opts.onLongPress?.(detail)
  }

  element.addEventListener('click', event => {
    if (!swallowClick) return
    swallowClick = false
    clearTimeout(swallowTimer)
    event.preventDefault()
    event.stopPropagation()
  }, { capture: true, signal })

  element.addEventListener('contextmenu', event => {
    if (!swallowContextMenu && activeSession?.source !== 'pointer') return
    event.preventDefault()
  }, { signal })

  element.addEventListener('pointerdown', event => {
    swallowClick = false
    swallowContextMenu = false
    clearTimeout(swallowTimer)
    const opts = readOptions()
    if (opts.disabled || !event.isPrimary || event.button !== 0 || event.defaultPrevented || activeSession) return

    const delay = Math.max(0, opts.delay ?? 500)
    const end = new AbortController()
    const { pointerId, clientX: startX, clientY: startY } = event
    activeSession = { source: 'pointer', pointerId, startX, startY, end }

    const doc = element.ownerDocument || document
    setPressing(true, opts)
    opts.onStart?.({ source: 'pointer', event })

    doc.addEventListener('pointermove', moveEvent => {
      if (!activeSession || moveEvent.pointerId !== activeSession.pointerId) return
      const currentOpts = readOptions()
      if (currentOpts.disabled) {
        cancel('disabled', moveEvent)
        return
      }
      const threshold = currentOpts.threshold ?? 10
      const distance = Math.hypot(moveEvent.clientX - activeSession.startX, moveEvent.clientY - activeSession.startY)
      if (distance > threshold) {
        cancel('move', moveEvent)
      }
    }, { passive: true, signal: end.signal })

    doc.addEventListener('pointerup', upEvent => {
      if (!activeSession || upEvent.pointerId !== activeSession.pointerId) return
      cancel('up', upEvent)
    }, { signal: end.signal })

    doc.addEventListener('pointercancel', cancelEvent => {
      if (!activeSession || cancelEvent.pointerId !== activeSession.pointerId) return
      cancel('cancel', cancelEvent)
    }, { signal: end.signal })

    timer = setTimeout(() => {
      if (!activeSession || activeSession.pointerId !== pointerId) return
      complete({ source: 'pointer', event })
    }, delay)
  }, { signal })

  element.addEventListener('keydown', event => {
    const opts = readOptions()
    if (opts.disabled || opts.keyboard === false || event.defaultPrevented || event.isComposing) return
    if (event.altKey || event.ctrlKey || event.metaKey) return

    if (event.key === 'Escape' && activeSession) {
      event.preventDefault()
      cancel('escape', event)
      return
    }

    const keys = opts.keys ?? DEFAULT_KEYS
    if (!keys.includes(event.key)) return
    if (event.repeat) return
    if (activeSession) return

    if (event.key === ' ') event.preventDefault()
    const delay = Math.max(0, opts.delay ?? 500)
    const end = new AbortController()
    activeSession = { source: 'keyboard', key: event.key, startX: 0, startY: 0, end }
    setPressing(true, opts)
    opts.onStart?.({ source: 'keyboard', event })

    timer = setTimeout(() => {
      if (!activeSession || activeSession.source !== 'keyboard') return
      complete({ source: 'keyboard', event })
    }, delay)
  }, { signal })

  element.addEventListener('keyup', event => {
    if (swallowClick && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault()
    }
    if (activeSession?.source === 'keyboard' && activeSession.key === event.key) {
      cancel('up', event)
    }
  }, { signal })

  element.addEventListener('blur', event => {
    if (activeSession) cancel('blur', event)
  }, { signal })

  return () => {
    if (activeSession) cancel('dispose')
    events.abort()
    clearPending()
    clearTimeout(swallowTimer)
    element.removeAttribute('data-long-pressing')
  }
}
