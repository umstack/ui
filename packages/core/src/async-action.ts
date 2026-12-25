export type AsyncActionStatus = 'idle' | 'busy' | 'success' | 'error'

export interface AsyncActionSnapshot<TResult> {
  readonly status: AsyncActionStatus
  readonly busy: boolean
  readonly data: TResult | undefined
  readonly error: unknown
  readonly runCount: number
}

export interface AsyncActionOptions<TResult> {
  /** Called when the current run succeeds (never called for ignored/late results). */
  onSuccess?: (data: TResult) => void
  /** Called when the current run rejects (never called for ignored/late errors). */
  onError?: (error: unknown) => void
  /** Called when the current run finishes with success or error. */
  onSettled?: () => void
}

/**
 * Runs an asynchronous action at most once at a time:
 * - Ignores double clicks / overlapping calls while busy.
 * - Ignores late resolutions or rejections after `cancel()`, `reset()`, or `dispose()`.
 * - Exposes reactive `status`, `busy`, `data`, `error`, and `runCount`.
 */
export class AsyncActionController<TArgs extends unknown[] = [], TResult = void> {
  private action: (...args: TArgs) => Promise<TResult> | TResult
  private options: AsyncActionOptions<TResult>
  private activeToken = 0
  private activeAbort: AbortController | undefined
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: AsyncActionSnapshot<TResult> = {
    status: 'idle',
    busy: false,
    data: undefined,
    error: undefined,
    runCount: 0,
  }

  constructor(
    action: (...args: TArgs) => Promise<TResult> | TResult,
    options: AsyncActionOptions<TResult> = {},
  ) {
    this.action = action
    this.options = options
  }

  private emit(next: AsyncActionSnapshot<TResult>): void {
    this.snapshot = next
    for (const listener of this.listeners) listener()
  }

  /** Update the underlying action or callbacks without losing state. */
  setAction(action: (...args: TArgs) => Promise<TResult> | TResult, options?: AsyncActionOptions<TResult>): void {
    this.action = action
    if (options) this.options = options
  }

  /** AbortSignal of the current run. Read it at the start of the action and pass it to `fetch`. */
  get signal(): AbortSignal | undefined {
    return this.activeAbort?.signal
  }

  getSnapshot(): AsyncActionSnapshot<TResult> {
    return this.snapshot
  }

  /**
   * Run the action if not currently busy.
   * Overlapping calls are ignored and resolve to `undefined`.
   */
  async run(...args: TArgs): Promise<TResult | undefined> {
    if (this.disposed || this.snapshot.busy) return undefined
    const token = ++this.activeToken
    const abort = typeof AbortController !== 'undefined' ? new AbortController() : undefined
    this.activeAbort = abort

    this.emit({
      status: 'busy',
      busy: true,
      data: this.snapshot.data,
      error: undefined,
      runCount: this.snapshot.runCount + 1,
    })

    let value: TResult
    try {
      value = await this.action(...args)
    } catch (error) {
      if (this.disposed || token !== this.activeToken) return undefined
      this.activeAbort = undefined
      this.emit({
        status: 'error',
        busy: false,
        data: this.snapshot.data,
        error,
        runCount: this.snapshot.runCount,
      })
      this.options.onError?.(error)
      this.options.onSettled?.()
      return undefined
    }

    // Outside `try`: an error in a success callback is not a failed action.
    if (this.disposed || token !== this.activeToken) return undefined
    this.activeAbort = undefined
    this.emit({
      status: 'success',
      busy: false,
      data: value,
      error: undefined,
      runCount: this.snapshot.runCount,
    })
    this.options.onSuccess?.(value)
    this.options.onSettled?.()
    return value
  }

  /** Cancel the active run so any late answer is ignored and return to idle. */
  cancel(): void {
    if (this.disposed) return
    this.activeToken += 1
    this.activeAbort?.abort()
    this.activeAbort = undefined
    if (this.snapshot.busy) {
      this.emit({
        ...this.snapshot,
        status: 'idle',
        busy: false,
      })
    }
  }

  /** Reset state back to initial idle and ignore any in-flight late answers. */
  reset(): void {
    if (this.disposed) return
    this.activeToken += 1
    this.activeAbort?.abort()
    this.activeAbort = undefined
    this.emit({
      status: 'idle',
      busy: false,
      data: undefined,
      error: undefined,
      runCount: 0,
    })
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
    this.activeToken += 1
    this.activeAbort?.abort()
    this.activeAbort = undefined
    this.listeners.clear()
  }
}

export function createAsyncAction<TArgs extends unknown[] = [], TResult = void>(
  action: (...args: TArgs) => Promise<TResult> | TResult,
  options?: AsyncActionOptions<TResult>,
): AsyncActionController<TArgs, TResult> {
  return new AsyncActionController(action, options)
}
