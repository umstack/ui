import { isEditable } from './editable.js'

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
  /** Ignores a held mouse button, which has a right click for the same purpose. */
  touchOnly?: boolean
  /** Keys that activate long press when held for `delay` ms. Defaults to `['Enter', ' ']`. */
  keys?: readonly string[]
  onStart?: (detail: LongPressEvent) => void
  onLongPress?: (detail: LongPressEvent) => void
  onCancel?: (detail: LongPressCancelEvent) => void
  onPressingChange?: (pressing: boolean) => void
}

const DEFAULT_KEYS: readonly string[] = ['Enter', ' ']
const ENTER_ACTIVATES = 'button, summary, a[href], input:is([type="button"], [type="submit"], [type="reset"], [type="image"])'
const SPACE_ACTIVATES = 'button, summary, input'

/**
 * Detect a sustained press via mouse, touch, pen, or keyboard (holding Space or Enter).
 * Cancels if the pointer moves past `threshold` px, is released early, blurs, or Escape is pressed.
 * A completed press swallows the click and touch context menu that follow its release. A short press still clicks,
 * with the keyboard too. Text fields inside the element keep their own keys and touch selection.
 */
export function observeLongPress(
  element: HTMLElement,
  options?: LongPressOptions | (() => LongPressOptions),
): () => void {
  if (typeof document === 'undefined') return () => {}

  const doc = element.ownerDocument
  const readOptions = (): LongPressOptions => (typeof options === 'function' ? options() : options) ?? {}
  const events = new AbortController()
  const { signal } = events

  let session: { source: LongPressSource; touch: boolean; key?: string; end: AbortController } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Set from the end of a completed press until its release has passed. */
  let release: { source: LongPressSource; touch: boolean; end: AbortController } | undefined
  let releaseTimer: ReturnType<typeof setTimeout> | undefined

  const setPressing = (next: boolean, opts: LongPressOptions) => {
    if (next) element.setAttribute('data-long-pressing', 'true')
    else element.removeAttribute('data-long-pressing')
    opts.onPressingChange?.(next)
  }

  const endRelease = () => {
    clearTimeout(releaseTimer)
    release?.end.abort()
    release = undefined
  }

  const endSession = () => {
    clearTimeout(timer)
    session?.end.abort()
    session = undefined
  }

  const cancel = (reason: LongPressCancelReason, event?: Event) => {
    if (!session) return
    const { source } = session
    endSession()
    const opts = readOptions()
    setPressing(false, opts)
    opts.onCancel?.({ source, reason, event })
  }

  /** The button, finger, or key is still down. Its release must not click, open a menu, or reach a newly focused control. */
  const swallowRelease = (source: LongPressSource, touch: boolean, key?: string) => {
    endRelease()
    const end = new AbortController()
    release = { source, touch, end }
    // The click follows the release in the same task, before any timer.
    const finish = () => { releaseTimer = setTimeout(endRelease, 0) }
    const listen = { capture: true, signal: end.signal }
    if (source === 'pointer') {
      doc.addEventListener('pointerup', finish, listen)
      doc.addEventListener('pointercancel', finish, listen)
    } else {
      doc.addEventListener('keydown', event => {
        if (event.key !== key || !event.repeat) return
        event.preventDefault()
        event.stopPropagation()
      }, listen)
      doc.addEventListener('keyup', event => {
        if (event.key !== key) return
        event.preventDefault()
        finish()
      }, listen)
    }
    doc.defaultView?.addEventListener('blur', endRelease, { signal: end.signal })
  }

  const start = (detail: LongPressEvent, touch: boolean, opts: LongPressOptions, key?: string) => {
    endRelease()
    const end = new AbortController()
    session = { source: detail.source, touch, key, end }
    timer = setTimeout(() => {
      endSession()
      const current = readOptions()
      setPressing(false, current)
      if (current.disabled) {
        current.onCancel?.({ source: detail.source, reason: 'disabled' })
        return
      }
      swallowRelease(detail.source, touch, key)
      current.onLongPress?.(detail)
    }, Math.max(0, opts.delay ?? 500))
    setPressing(true, opts)
    opts.onStart?.(detail)
    return end.signal
  }

  element.addEventListener('click', event => {
    if (!release) return
    event.preventDefault()
    event.stopPropagation()
  }, { capture: true, signal })

  element.addEventListener('contextmenu', event => {
    // The menu of a touch or pen opens from the same long press. A mouse asks for it with another button.
    if ((session ?? release)?.touch) event.preventDefault()
  }, { signal })

  element.addEventListener('pointerdown', event => {
    const opts = readOptions()
    if (opts.disabled || !event.isPrimary || event.button !== 0 || event.defaultPrevented || session || isEditable(event)) return
    if (opts.touchOnly && event.pointerType === 'mouse') return

    const { pointerId, clientX: startX, clientY: startY } = event
    const ended = start({ source: 'pointer', event }, event.pointerType !== 'mouse', opts)

    doc.addEventListener('pointermove', moveEvent => {
      if (moveEvent.pointerId !== pointerId) return
      const current = readOptions()
      if (current.disabled) cancel('disabled', moveEvent)
      else if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > (current.threshold ?? 10)) cancel('move', moveEvent)
    }, { passive: true, signal: ended })
    doc.addEventListener('pointerup', upEvent => {
      if (upEvent.pointerId === pointerId) cancel('up', upEvent)
    }, { signal: ended })
    doc.addEventListener('pointercancel', cancelEvent => {
      if (cancelEvent.pointerId === pointerId) cancel('cancel', cancelEvent)
    }, { signal: ended })
  }, { signal })

  element.addEventListener('keydown', event => {
    const opts = readOptions()
    if (opts.disabled || opts.keyboard === false || event.defaultPrevented || event.isComposing) return
    if (event.altKey || event.ctrlKey || event.metaKey || isEditable(event)) return

    if (event.key === 'Escape' && session) {
      event.preventDefault()
      event.stopPropagation()
      const { source, touch, key } = session
      cancel('escape', event)
      swallowRelease(source, touch, key)
      return
    }

    if (!(opts.keys ?? DEFAULT_KEYS).includes(event.key)) return
    const target = event.target as Element
    // Enter clicks on key down, and again on every repeat, so a short press clicks on key up instead.
    // Space clicks on key up by itself, and scrolls the page from anything that is not a control.
    if (event.key === 'Enter' && target.matches(ENTER_ACTIVATES) || event.key === ' ' && !target.matches(SPACE_ACTIVATES)) event.preventDefault()
    if (event.repeat || session) return
    start({ source: 'keyboard', event }, false, opts, event.key)
  }, { signal })

  element.addEventListener('keyup', event => {
    if (session?.source !== 'keyboard' || session.key !== event.key) return
    const target = event.target
    cancel('up', event)
    if (event.key === 'Enter' && target instanceof HTMLElement && target.matches(ENTER_ACTIVATES)) target.click()
  }, { signal })

  element.addEventListener('focusout', event => {
    if (session?.source === 'keyboard') cancel('blur', event)
  }, { signal })

  return () => {
    cancel('dispose')
    endRelease()
    events.abort()
  }
}
