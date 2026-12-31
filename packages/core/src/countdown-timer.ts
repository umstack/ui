export interface CountdownTimerOptions {
  /** Initial duration in milliseconds. Ignored if `targetTime` is provided. */
  durationMs?: number
  /** Absolute wall-clock deadline (epoch ms). Survives computer sleep accurately. */
  targetTime?: number
  /** Refresh cadence in milliseconds while running. Defaults to `1000`. */
  intervalMs?: number
  /** Automatically begin counting down on client creation. Defaults to `false`. */
  autoStart?: boolean
  /** Wall-clock function returning epoch ms. Defaults to `Date.now`. */
  now?: () => number
  /** Invoked at most once when the countdown reaches `0`. */
  onComplete?: () => void
}

export interface CountdownTimerSnapshot {
  readonly remainingMs: number
  readonly running: boolean
  readonly completed: boolean
  readonly targetTime: number | null
}

function clampNonNegative(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return value > 0 ? value : 0
}

/**
 * Wall-clock countdown controller. Computes remaining time from `targetTime - now()`
 * and re-synchronizes on `visibilitychange`, so it stays accurate after device sleep
 * or background tab throttling instead of counting timer ticks.
 */
export class CountdownTimerController {
  private readonly initialDurationMs: number
  private readonly intervalMs: number
  private readonly now: () => number
  private onComplete: (() => void) | undefined
  private targetTime: number | null
  private remainingMs: number
  private running = false
  private completed = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private visibilityBound = false
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: CountdownTimerSnapshot

  constructor(options: CountdownTimerOptions = {}) {
    this.now = options.now ?? (() => Date.now())
    this.intervalMs = Math.max(16, clampNonNegative(options.intervalMs, 1000))
    this.onComplete = options.onComplete

    if (options.targetTime !== undefined && Number.isFinite(options.targetTime)) {
      this.targetTime = options.targetTime
      this.remainingMs = Math.max(0, options.targetTime - this.now())
      this.initialDurationMs = this.remainingMs
    } else {
      this.initialDurationMs = clampNonNegative(options.durationMs, 0)
      this.remainingMs = this.initialDurationMs
      this.targetTime = null
    }

    this.completed = this.remainingMs === 0 && (options.targetTime !== undefined || options.autoStart === true)
    this.snapshot = this.buildSnapshot()

    if (options.autoStart && !this.completed && typeof window !== 'undefined') {
      this.start()
    }
  }

  private buildSnapshot(): CountdownTimerSnapshot {
    return {
      remainingMs: this.remainingMs,
      running: this.running,
      completed: this.completed,
      targetTime: this.targetTime,
    }
  }

  private emit(): void {
    const next = this.buildSnapshot()
    if (
      next.remainingMs === this.snapshot.remainingMs &&
      next.running === this.snapshot.running &&
      next.completed === this.snapshot.completed &&
      next.targetTime === this.snapshot.targetTime
    ) {
      return
    }
    this.snapshot = next
    for (const listener of this.listeners) listener()
  }

  private readonly handleVisibility = (): void => {
    if (typeof document !== 'undefined' && !document.hidden) {
      this.sync()
    }
  }

  private bindRuntime(): void {
    clearTimeout(this.timer)
    // Tick when the remaining time crosses a full interval, and exactly at the end.
    this.timer = setTimeout(() => this.sync(), this.remainingMs % this.intervalMs || this.intervalMs)
    if (!this.visibilityBound && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibility)
      this.visibilityBound = true
    }
  }

  private unbindRuntime(): void {
    clearTimeout(this.timer)
    this.timer = undefined
    if (this.visibilityBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibility)
      this.visibilityBound = false
    }
  }

  getSnapshot(): CountdownTimerSnapshot {
    return this.snapshot
  }

  setOnComplete(onComplete: (() => void) | undefined): void {
    this.onComplete = onComplete
  }

  /** Recompute remaining time against the real clock right now. */
  sync(): void {
    if (this.disposed || !this.running || this.targetTime === null) return
    const nextRemaining = Math.max(0, this.targetTime - this.now())
    this.remainingMs = nextRemaining
    if (nextRemaining === 0) {
      this.running = false
      this.completed = true
      this.unbindRuntime()
      this.emit()
      this.onComplete?.()
      return
    }
    this.bindRuntime()
    this.emit()
  }

  /** Start counting down from an optional duration (ms), or from the current remaining/target time. */
  start(durationMs?: number): void {
    if (this.disposed) return
    if (durationMs !== undefined) {
      const clamped = clampNonNegative(durationMs, 0)
      this.remainingMs = clamped
      this.targetTime = this.now() + clamped
    } else if (this.targetTime === null || this.completed) {
      const startDuration = this.completed ? this.initialDurationMs : this.remainingMs
      this.remainingMs = startDuration
      this.targetTime = this.now() + startDuration
    } else {
      this.remainingMs = Math.max(0, this.targetTime - this.now())
    }

    if (this.remainingMs === 0) {
      this.running = false
      this.completed = true
      this.unbindRuntime()
      this.emit()
      this.onComplete?.()
      return
    }

    this.completed = false
    this.running = true
    this.bindRuntime()
    this.emit()
  }

  /** Start counting down toward a specific wall-clock epoch timestamp (ms). */
  startUntil(targetTime: number): void {
    if (this.disposed || !Number.isFinite(targetTime)) return
    this.targetTime = targetTime
    this.remainingMs = Math.max(0, targetTime - this.now())
    if (this.remainingMs === 0) {
      this.running = false
      this.completed = true
      this.unbindRuntime()
      this.emit()
      this.onComplete?.()
      return
    }
    this.completed = false
    this.running = true
    this.bindRuntime()
    this.emit()
  }

  pause(): void {
    this.sync()
    if (this.disposed || !this.running) return
    this.running = false
    this.targetTime = null
    this.unbindRuntime()
    this.emit()
  }

  resume(): void {
    if (this.disposed || this.running || this.completed || this.remainingMs <= 0) return
    this.targetTime = this.now() + this.remainingMs
    this.running = true
    this.bindRuntime()
    this.emit()
  }

  reset(durationMs?: number): void {
    if (this.disposed) return
    this.unbindRuntime()
    this.running = false
    this.completed = false
    this.targetTime = null
    this.remainingMs = durationMs !== undefined ? clampNonNegative(durationMs, 0) : this.initialDurationMs
    this.emit()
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
    this.unbindRuntime()
    this.listeners.clear()
  }
}

export function createCountdownTimer(options?: CountdownTimerOptions): CountdownTimerController {
  return new CountdownTimerController(options)
}
