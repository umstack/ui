import { createMediaQuery, reducedMotionQuery } from './media-query.js'

export type PresenceState = 'open' | 'closing' | 'closed'

export interface PresenceSnapshot {
  /** Whether the element should remain mounted in the DOM. */
  present: boolean
  /** Lifecycle state: `'open'`, `'closing'` (exit animation running), or `'closed'`. */
  state: PresenceState
}

export interface PresenceControllerOptions {
  /** Initial open state. */
  open: boolean
  /** Called whenever `present` or `state` changes. */
  onChange?: (snapshot: PresenceSnapshot) => void
  /** Called once a closing transition finishes without being interrupted by reopening. */
  onExitComplete?: () => void
}

/** Time to wait past the expected end, for a browser that delays or drops the end of an animation. */
const GRACE_MS = 100

/** Longest `duration + delay` of the CSS lists, for environments without the Web Animations API. */
function cssMotionMs(element: Element): number {
  const style = getComputedStyle(element)
  const longest = (durations = '', delays = '') => {
    const ms = (value = '') => (Number.parseFloat(value) || 0) * (value.trim().endsWith('ms') ? 1 : 1000)
    const delayList = delays.split(',')
    return Math.max(...durations.split(',').map((duration, index) =>
      ms(duration) > 0 ? ms(duration) + ms(delayList[index % delayList.length]) : 0))
  }
  return Math.max(
    style.animationName && style.animationName !== 'none' ? longest(style.animationDuration, style.animationDelay) : 0,
    longest(style.transitionDuration, style.transitionDelay),
  )
}

/** Animations and transitions of the element itself that will end. An endless one, such as a pulse, is not a closing animation. */
function exitAnimations(element: Element): Animation[] {
  return element.getAnimations().filter(({ playState, effect }) =>
    playState !== 'finished' && playState !== 'idle' && Number.isFinite(Number(effect?.getComputedTiming().endTime)))
}

function remainingMs({ effect, currentTime, playbackRate }: Animation): number {
  const left = Number(effect?.getComputedTiming().endTime) - Number(currentTime ?? 0)
  return Math.max(0, left / (Math.abs(playbackRate) || 1))
}

/**
 * Keeps an element mounted while its closing CSS animations and transitions play, until the last of them ends.
 * Animations of its children do not count. Unmounts at once when `prefers-reduced-motion: reduce` is active, after
 * two frames when nothing animates, and cleanly cancels exit cleanup if `open` turns back to `true` mid-close.
 */
export class PresenceController {
  private open: boolean
  private state: PresenceState
  private element: Element | null = null
  /** Aborted when the current close ends or is interrupted. */
  private exit: AbortController | undefined
  private disposed = false

  constructor(private readonly options: PresenceControllerOptions) {
    this.open = Boolean(options.open)
    this.state = this.open ? 'open' : 'closed'
  }

  get snapshot(): PresenceSnapshot {
    return { present: this.state !== 'closed', state: this.state }
  }

  setElement(element: Element | null): void {
    if (this.disposed || this.element === element) return
    this.element = element
    if (this.state !== 'closing') return
    if (element) this.watchExit(element)
    else this.finishClose()
  }

  setOpen(nextOpen: boolean): void {
    const open = Boolean(nextOpen)
    if (this.disposed || open === this.open) return
    this.open = open
    if (open) {
      this.exit?.abort()
      this.transition('open')
      return
    }
    // Nothing on the page can animate, or the user asked for no motion.
    if (!this.element?.isConnected || createMediaQuery(reducedMotionQuery).getSnapshot()) {
      this.finishClose()
      return
    }
    this.transition('closing')
    // The owner may have reopened, disposed, or swapped the element from its callback.
    if (this.state === 'closing' && !this.disposed && this.element) this.watchExit(this.element)
  }

  dispose(): void {
    this.disposed = true
    this.exit?.abort()
    this.element = null
  }

  private transition(next: PresenceState): void {
    if (this.state === next) return
    this.state = next
    this.options.onChange?.(this.snapshot)
  }

  private finishClose(): void {
    this.exit?.abort()
    this.transition('closed')
    if (this.state === 'closed') this.options.onExitComplete?.()
  }

  private watchExit(element: Element): void {
    this.exit?.abort()
    const exit = this.exit = new AbortController()
    const { signal } = exit
    const finish = () => {
      if (!signal.aborted) this.finishClose()
    }
    const wait = (ms: number, next: () => void) => {
      const timer = setTimeout(next, ms)
      signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
    }

    signal.addEventListener('abort', createMediaQuery(reducedMotionQuery).subscribe(reduced => {
      if (reduced) finish()
    }), { once: true })

    let deadline: ReturnType<typeof setTimeout> | undefined
    signal.addEventListener('abort', () => clearTimeout(deadline), { once: true })
    const settle = () => {
      if (signal.aborted) return
      if (!element.isConnected) return finish()
      if (typeof element.getAnimations !== 'function') {
        wait(cssMotionMs(element), finish)
        return
      }
      const running = exitAnimations(element)
      if (!running.length) return finish()
      clearTimeout(deadline)
      deadline = setTimeout(finish, Math.max(...running.map(remainingMs)) + GRACE_MS)
      // A cancelled animation may have been replaced by another one, so look again when all of them settle.
      void Promise.allSettled(running.map(animation => animation.finished)).then(settle)
    }

    // The closing styles apply only after the owner has rendered `closing`, which a framework may do in a later task.
    // Until then an opening animation can still run. A hidden page paints no frames, so a timer goes on without them.
    let frame = 0
    let begun = false
    const begin = () => {
      if (begun) return
      begun = true
      cancelAnimationFrame(frame)
      settle()
    }
    signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(begin) })
    wait(GRACE_MS, begin)
  }
}
