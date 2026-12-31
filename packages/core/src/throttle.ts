export interface ThrottleOptions {
  /** Minimum milliseconds between invocations. Defaults to `100`. */
  intervalMs?: number
  /** Invoke immediately on the leading edge of the interval. Defaults to `true`. */
  leading?: boolean
  /** Invoke once at the trailing edge with the latest arguments. Defaults to `true`. */
  trailing?: boolean
  /** Clock function returning milliseconds. Defaults to `Date.now`. */
  now?: () => number
}

/**
 * Throttles high-frequency callbacks (such as scroll or pointermove handlers)
 * with configurable leading and trailing edge execution and explicit cleanup.
 */
export class Throttler<TArgs extends unknown[] = []> {
  private fn: (...args: TArgs) => void
  private intervalMs: number
  private leading: boolean
  private trailing: boolean
  private readonly now: () => number
  private lastInvokeAt: number | null = null
  private pendingArgs: TArgs | null = null
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(fn: (...args: TArgs) => void, options: ThrottleOptions = {}) {
    this.fn = fn
    this.intervalMs = Number.isFinite(options.intervalMs) && (options.intervalMs ?? 100) >= 0 ? options.intervalMs! : 100
    this.leading = options.leading ?? true
    this.trailing = options.trailing ?? true
    this.now = options.now ?? (() => Date.now())
  }

  setCallback(fn: (...args: TArgs) => void): void {
    this.fn = fn
  }

  setOptions(options: Pick<ThrottleOptions, 'intervalMs' | 'leading' | 'trailing'>): void {
    if (options.intervalMs !== undefined && Number.isFinite(options.intervalMs) && options.intervalMs >= 0) {
      this.intervalMs = options.intervalMs
    }
    if (options.leading !== undefined) this.leading = options.leading
    if (options.trailing !== undefined) this.trailing = options.trailing
  }

  private invoke(args: TArgs, timestamp: number): void {
    this.lastInvokeAt = timestamp
    this.pendingArgs = null
    this.fn(...args)
  }

  private scheduleTrailing(remaining: number): void {
    if (this.timer !== undefined) return
    this.timer = setTimeout(() => {
      this.timer = undefined
      if (this.trailing && this.pendingArgs !== null) {
        const args = this.pendingArgs
        this.invoke(args, this.now())
      } else {
        this.lastInvokeAt = null
      }
    }, Math.max(0, remaining))
  }

  call(...args: TArgs): void {
    if (!this.leading && !this.trailing) return

    const timestamp = this.now()
    if (this.intervalMs === 0) {
      this.invoke(args, timestamp)
      return
    }

    if (this.lastInvokeAt === null) {
      if (this.leading) {
        this.invoke(args, timestamp)
        return
      }
      this.lastInvokeAt = timestamp
    }

    const elapsed = timestamp - this.lastInvokeAt
    // A clock that moved back must not make the wait longer than one interval.
    const remaining = Math.min(this.intervalMs, this.intervalMs - elapsed)

    if (remaining <= 0) {
      if (this.timer !== undefined) {
        clearTimeout(this.timer)
        this.timer = undefined
      }
      if (this.leading) {
        this.invoke(args, timestamp)
      } else if (this.trailing) {
        this.lastInvokeAt = timestamp
        this.pendingArgs = args
        this.scheduleTrailing(this.intervalMs)
      }
      return
    }

    if (this.trailing) {
      this.pendingArgs = args
      this.scheduleTrailing(remaining)
    }
  }

  /** Run any pending trailing invocation immediately. */
  flush(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
    if (this.pendingArgs !== null) {
      const args = this.pendingArgs
      this.invoke(args, this.now())
    }
  }

  /** Cancel any pending trailing call and reset cooldown state. */
  cancel(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
    this.pendingArgs = null
    this.lastInvokeAt = null
  }

  pending(): boolean {
    return this.pendingArgs !== null
  }
}

export function createThrottle<TArgs extends unknown[] = []>(
  fn: (...args: TArgs) => void,
  options?: ThrottleOptions,
): Throttler<TArgs> {
  return new Throttler(fn, options)
}
