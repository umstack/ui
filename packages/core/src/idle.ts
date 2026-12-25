export interface IdleOptions {
  /** Inactivity timeout in milliseconds. Defaults to `60_000` (1 minute). */
  timeoutMs?: number
  /** DOM events treated as user activity. */
  events?: readonly string[]
  /** Re-evaluate idle status when the tab becomes visible. Defaults to `true`. */
  detectVisibility?: boolean
  /** Initial idle state before activity is observed. Defaults to `false`. */
  initialIdle?: boolean
  /** Clock function returning epoch milliseconds. Defaults to `Date.now`. */
  now?: () => number
  onIdle?: () => void
  onActive?: () => void
}

export interface IdleSnapshot {
  readonly idle: boolean
  /** Time of the last activity, as of the last idle/active change (it is not updated on every event). */
  readonly lastActiveAt: number
}

const DEFAULT_IDLE_EVENTS: readonly string[] = [
  'pointerdown',
  'pointermove',
  'keydown',
  'wheel',
  'touchstart',
  'scroll',
]

/** Longer delays overflow the browser timer and fire at once. */
const MAX_TIMER_MS = 2 ** 31 - 1
/** `capture` also sees nested scrolling and events that a widget stops. */
const LISTENER_OPTIONS = { passive: true, capture: true }

/**
 * Tracks whether the user has been inactive for `timeoutMs`.
 * Uses passive listeners on `window` and wall-clock elapsed checks so sleep or
 * throttled background tabs still transition accurately.
 */
export class IdleController {
  private readonly timeoutMs: number
  private readonly events: readonly string[]
  private readonly detectVisibility: boolean
  private readonly now: () => number
  private onIdle: (() => void) | undefined
  private onActive: (() => void) | undefined
  private idle: boolean
  private lastActiveAt: number
  private paused = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private bound = false
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: IdleSnapshot

  constructor(options: IdleOptions = {}) {
    this.timeoutMs = Number.isFinite(options.timeoutMs) && (options.timeoutMs ?? 60_000) > 0
      ? options.timeoutMs!
      : 60_000
    this.events = options.events ?? DEFAULT_IDLE_EVENTS
    this.detectVisibility = options.detectVisibility ?? true
    this.now = options.now ?? (() => Date.now())
    this.onIdle = options.onIdle
    this.onActive = options.onActive
    this.idle = Boolean(options.initialIdle)
    this.lastActiveAt = this.now()
    this.snapshot = { idle: this.idle, lastActiveAt: this.lastActiveAt }

    if (typeof window !== 'undefined') {
      this.bind()
      if (!this.idle) this.armTimer(this.timeoutMs)
    }
  }

  private emit(): void {
    this.snapshot = { idle: this.idle, lastActiveAt: this.lastActiveAt }
    for (const listener of this.listeners) listener()
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
  }

  private armTimer(delayMs: number): void {
    this.clearTimer()
    if (this.disposed || this.paused) return
    this.timer = setTimeout(() => {
      this.timer = undefined
      if (this.disposed || this.paused) return
      const elapsed = this.now() - this.lastActiveAt
      const remaining = this.timeoutMs - elapsed
      if (remaining > 0) {
        this.armTimer(remaining)
        return
      }
      this.becomeIdle()
    }, Math.min(MAX_TIMER_MS, Math.max(0, delayMs)))
  }

  private becomeIdle(): void {
    if (this.idle) return
    this.idle = true
    this.emit()
    this.onIdle?.()
  }

  private readonly handleActivity = (): void => {
    if (this.disposed || this.paused) return
    // After sleep the first event can arrive before the timer: the person was away all the same.
    if (this.now() - this.lastActiveAt >= this.timeoutMs) this.becomeIdle()
    if (this.disposed) return
    this.lastActiveAt = this.now()
    const wasIdle = this.idle
    this.idle = false
    this.armTimer(this.timeoutMs)
    if (wasIdle) {
      this.emit()
      this.onActive?.()
    }
  }

  private readonly handleVisibility = (): void => {
    if (this.disposed || this.paused || typeof document === 'undefined' || document.hidden) return
    const elapsed = this.now() - this.lastActiveAt
    if (elapsed >= this.timeoutMs) {
      this.clearTimer()
      this.becomeIdle()
    } else if (!this.idle) {
      this.armTimer(this.timeoutMs - elapsed)
    }
  }

  private bind(): void {
    if (this.bound || typeof window === 'undefined') return
    this.bound = true
    for (const eventName of this.events) {
      window.addEventListener(eventName, this.handleActivity, LISTENER_OPTIONS)
    }
    if (this.detectVisibility && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibility)
    }
  }

  setCallbacks(callbacks: Pick<IdleOptions, 'onIdle' | 'onActive'>): void {
    this.onIdle = callbacks.onIdle
    this.onActive = callbacks.onActive
  }

  getSnapshot(): IdleSnapshot {
    return this.snapshot
  }

  /** Treat the user as active right now and restart the inactivity timer. */
  reset(): void {
    if (this.disposed) return
    const wasIdle = this.idle
    this.lastActiveAt = this.now()
    this.idle = false
    if (!this.paused && typeof window !== 'undefined') {
      this.armTimer(this.timeoutMs)
    }
    this.emit()
    if (wasIdle) this.onActive?.()
  }

  pause(): void {
    this.paused = true
    this.clearTimer()
  }

  /** Start watching again. Time spent paused does not count as idle. */
  resume(): void {
    if (this.disposed || !this.paused) return
    this.paused = false
    if (!this.idle) {
      this.lastActiveAt = this.now()
      this.armTimer(this.timeoutMs)
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.clearTimer()
    if (this.bound && typeof window !== 'undefined') {
      for (const eventName of this.events) {
        window.removeEventListener(eventName, this.handleActivity, LISTENER_OPTIONS)
      }
      if (this.detectVisibility && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.handleVisibility)
      }
      this.bound = false
    }
    this.listeners.clear()
  }
}

export function createIdle(options?: IdleOptions): IdleController {
  return new IdleController(options)
}
