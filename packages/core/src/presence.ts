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

/** Parse a CSS comma-separated time list (e.g. `'150ms, 0.2s'`) into its maximum duration in ms. */
function maxCssTimeMs(raw: string | undefined): number {
  if (!raw) return 0
  let max = 0
  for (const part of raw.split(',')) {
    const trimmed = part.trim().toLowerCase()
    if (!trimmed) continue
    if (trimmed.endsWith('ms')) {
      const value = Number.parseFloat(trimmed.slice(0, -2))
      if (Number.isFinite(value) && value > max) max = value
    } else if (trimmed.endsWith('s')) {
      const value = Number.parseFloat(trimmed.slice(0, -1)) * 1000
      if (Number.isFinite(value) && value > max) max = value
    }
  }
  return max
}

function exitMotionBudgetMs(element: Element): number {
  if (typeof getComputedStyle !== 'function') return 0
  const style = getComputedStyle(element)
  const hasAnimation = style.animationName && style.animationName !== 'none'
  const animDuration = hasAnimation ? maxCssTimeMs(style.animationDuration) : 0
  const animDelay = hasAnimation ? maxCssTimeMs(style.animationDelay) : 0

  const hasTransition = style.transitionProperty && style.transitionProperty !== 'none'
  const transDuration = hasTransition ? maxCssTimeMs(style.transitionDuration) : 0
  const transDelay = hasTransition ? maxCssTimeMs(style.transitionDelay) : 0

  const cssTotal = Math.max(animDuration > 0 ? animDuration + animDelay : 0, transDuration > 0 ? transDuration + transDelay : 0)

  if (typeof element.getAnimations === 'function') {
    try {
      const running = element.getAnimations().filter(anim => anim.playState !== 'finished' && anim.playState !== 'idle')
      if (running.length > 0 && cssTotal === 0) {
        return 1000
      }
    } catch {
      // Ignore environments with partial Web Animations API implementations.
    }
  }

  return cssTotal
}

/**
 * Keeps an element mounted while its closing CSS animation or transition plays.
 * Unmounts immediately when `prefers-reduced-motion: reduce` is active or no closing animation runs,
 * and cleanly cancels exit cleanup if `open` turns back to `true` mid-close.
 */
export class PresenceController {
  private open: boolean
  private state: PresenceState
  private element: Element | null = null
  private generation = 0
  private exitAbort: AbortController | undefined
  private fallbackTimer: ReturnType<typeof setTimeout> | undefined
  private stopMotionWatch: (() => void) | undefined
  private disposed = false

  constructor(private readonly options: PresenceControllerOptions) {
    this.open = Boolean(options.open)
    this.state = this.open ? 'open' : 'closed'
  }

  get snapshot(): PresenceSnapshot {
    return {
      present: this.state !== 'closed',
      state: this.state,
    }
  }

  setElement(element: Element | null): void {
    if (this.element === element) return
    this.element = element
    if (this.state === 'closing') {
      if (!element) {
        this.finishClose()
      } else {
        this.watchExit(element)
      }
    }
  }

  setOpen(nextOpen: boolean): void {
    const desired = Boolean(nextOpen)
    if (this.disposed) return
    if (desired === this.open) return
    this.open = desired

    if (desired) {
      this.cancelExit()
      this.transition('open')
      return
    }

    if (this.state === 'closed') return

    // Reduced motion or missing element closes without waiting for exit motion.
    if (this.isReducedMotion() || !this.element || !this.element.isConnected) {
      this.cancelExit()
      this.transition('closed')
      this.options.onExitComplete?.()
      return
    }

    this.transition('closing')
    this.watchExit(this.element)
  }

  dispose(): void {
    this.disposed = true
    this.cancelExit()
    this.element = null
  }

  private isReducedMotion(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return createMediaQuery(reducedMotionQuery, false).getSnapshot()
  }

  private transition(next: PresenceState): void {
    if (this.state === next) return
    this.state = next
    this.options.onChange?.(this.snapshot)
  }

  private cancelExit(): void {
    this.generation++
    this.exitAbort?.abort()
    this.exitAbort = undefined
    clearTimeout(this.fallbackTimer)
    this.fallbackTimer = undefined
    this.stopMotionWatch?.()
    this.stopMotionWatch = undefined
  }

  private finishClose(): void {
    if (this.disposed || this.state !== 'closing') return
    this.cancelExit()
    this.transition('closed')
    this.options.onExitComplete?.()
  }

  private watchExit(element: Element): void {
    this.cancelExit()
    const currentGen = this.generation
    const abort = new AbortController()
    this.exitAbort = abort
    const { signal } = abort

    const onEnd = (event: Event) => {
      if (event.target !== element || currentGen !== this.generation) return
      this.finishClose()
    }

    for (const type of ['animationend', 'animationcancel', 'transitionend', 'transitioncancel'] as const) {
      element.addEventListener(type, onEnd, { signal })
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.stopMotionWatch = createMediaQuery(reducedMotionQuery, false).subscribe(reduced => {
        if (reduced && currentGen === this.generation && this.state === 'closing') {
          this.finishClose()
        }
      })
    }

    // Check computed closing motion after the DOM has reflected `state = 'closing'`.
    queueMicrotask(() => {
      if (signal.aborted || currentGen !== this.generation || this.state !== 'closing') return
      if (this.isReducedMotion() || !element.isConnected) {
        this.finishClose()
        return
      }
      const budget = exitMotionBudgetMs(element)
      if (budget <= 0) {
        this.finishClose()
        return
      }
      this.fallbackTimer = setTimeout(() => {
        if (currentGen === this.generation && this.state === 'closing') {
          this.finishClose()
        }
      }, budget + 50)
    })
  }
}
