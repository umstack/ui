export interface DelayedLoadingOptions {
  /** Initial loading state. Defaults to `false`. */
  loading?: boolean
  /** Wait this many milliseconds before showing the spinner. Defaults to `200`. */
  delayMs?: number
  /** Once shown, keep the spinner visible for at least this many milliseconds. Defaults to `400`. */
  minDurationMs?: number
  /** Clock function returning milliseconds. Defaults to `Date.now`. */
  now?: () => number
}

export interface DelayedLoadingSnapshot {
  readonly loading: boolean
  readonly visible: boolean
}

function clampMs(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return value > 0 ? value : 0
}

/**
 * Prevents spinner flicker: waits `delayMs` before showing a spinner, and once
 * shown keeps it visible for at least `minDurationMs`.
 */
export class DelayedLoadingController {
  private delayMs: number
  private minDurationMs: number
  private readonly now: () => number
  private loading = false
  private visible = false
  private shownAt: number | null = null
  private showTimer: ReturnType<typeof setTimeout> | undefined
  private hideTimer: ReturnType<typeof setTimeout> | undefined
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: DelayedLoadingSnapshot

  constructor(options: DelayedLoadingOptions = {}) {
    this.delayMs = clampMs(options.delayMs, 200)
    this.minDurationMs = clampMs(options.minDurationMs, 400)
    this.now = options.now ?? (() => Date.now())
    this.loading = Boolean(options.loading)
    this.visible = this.loading && this.delayMs === 0
    if (this.visible) this.shownAt = this.now()
    this.snapshot = { loading: this.loading, visible: this.visible }

    // Only arm a show timer on the client to avoid open timers during SSR.
    if (this.loading && !this.visible && typeof window !== 'undefined') {
      this.scheduleShow()
    }
  }

  private emit(): void {
    if (this.snapshot.loading === this.loading && this.snapshot.visible === this.visible) return
    this.snapshot = { loading: this.loading, visible: this.visible }
    for (const listener of this.listeners) listener()
  }

  private clearShowTimer(): void {
    if (this.showTimer !== undefined) {
      clearTimeout(this.showTimer)
      this.showTimer = undefined
    }
  }

  private clearHideTimer(): void {
    if (this.hideTimer !== undefined) {
      clearTimeout(this.hideTimer)
      this.hideTimer = undefined
    }
  }

  private scheduleShow(): void {
    this.clearShowTimer()
    if (this.delayMs === 0) {
      this.visible = true
      this.shownAt = this.now()
      this.emit()
      return
    }
    this.showTimer = setTimeout(() => {
      this.showTimer = undefined
      if (this.disposed || !this.loading) return
      this.visible = true
      this.shownAt = this.now()
      this.emit()
    }, this.delayMs)
  }

  private scheduleHide(): void {
    this.clearHideTimer()
    const elapsed = this.shownAt === null ? this.minDurationMs : Math.max(0, this.now() - this.shownAt)
    const remaining = this.minDurationMs - elapsed
    if (remaining <= 0) {
      this.visible = false
      this.shownAt = null
      this.emit()
      return
    }
    this.hideTimer = setTimeout(() => {
      this.hideTimer = undefined
      if (this.disposed || this.loading) return
      this.visible = false
      this.shownAt = null
      this.emit()
    }, remaining)
  }

  getSnapshot(): DelayedLoadingSnapshot {
    return this.snapshot
  }

  setOptions(options: Pick<DelayedLoadingOptions, 'delayMs' | 'minDurationMs'>): void {
    if (options.delayMs !== undefined) this.delayMs = clampMs(options.delayMs, 200)
    if (options.minDurationMs !== undefined) this.minDurationMs = clampMs(options.minDurationMs, 400)
  }

  setLoading(nextLoading: boolean): void {
    if (this.disposed) return
    const loading = Boolean(nextLoading)
    if (loading === this.loading) {
      // If constructed in SSR with loading=true and later synced on client, arm timer once.
      if (loading && !this.visible && this.showTimer === undefined) {
        this.scheduleShow()
      }
      return
    }

    this.loading = loading
    if (loading) {
      this.clearHideTimer()
      if (!this.visible) {
        this.scheduleShow()
      }
      this.emit()
    } else {
      this.clearShowTimer()
      if (this.visible) {
        this.scheduleHide()
      }
      this.emit()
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
    this.clearShowTimer()
    this.clearHideTimer()
    this.listeners.clear()
  }
}

export function createDelayedLoading(options?: DelayedLoadingOptions): DelayedLoadingController {
  return new DelayedLoadingController(options)
}
