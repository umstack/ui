export interface FullscreenOptions {
  /** Default element to take fullscreen. Falls back to `document.documentElement`. */
  target?: () => Element | null | undefined
  onChange?: (isFullscreen: boolean) => void
  onError?: (error: unknown) => void
}

export interface FullscreenSnapshot {
  readonly isFullscreen: boolean
  readonly supported: boolean
  readonly error: unknown
}

function isFullscreenSupported(target?: Element | null): boolean {
  if (typeof document === 'undefined') return false
  if (document.fullscreenEnabled === false) return false
  const candidate = target ?? document.documentElement
  return Boolean(
    candidate &&
    typeof candidate.requestFullscreen === 'function' &&
    typeof document.exitFullscreen === 'function',
  )
}

/**
 * Fullscreen mode controller using the standard Fullscreen API.
 * Reports `supported: false` where the browser does not support element fullscreen
 * (such as iPhone Safari) and releases document listeners on disposal.
 */
export class FullscreenController {
  private getTarget: (() => Element | null | undefined) | undefined
  private onChange: ((isFullscreen: boolean) => void) | undefined
  private onError: ((error: unknown) => void) | undefined
  private readonly listeners = new Set<() => void>()
  private snapshot: FullscreenSnapshot
  private bound = false
  private requesting = false
  private disposed = false

  constructor(options: FullscreenOptions = {}) {
    this.getTarget = options.target
    this.onChange = options.onChange
    this.onError = options.onError
    this.snapshot = this.readSnapshot(null)
    if (typeof document !== 'undefined') {
      this.bind()
    }
  }

  private resolveTarget(explicit?: Element | null): Element | null {
    if (explicit !== undefined) return explicit
    const fromOption = this.getTarget?.()
    if (fromOption) return fromOption
    return typeof document !== 'undefined' ? document.documentElement : null
  }

  private readSnapshot(error: unknown): FullscreenSnapshot {
    if (typeof document === 'undefined') {
      return { isFullscreen: false, supported: false, error }
    }
    const target = this.getTarget?.() ?? null
    const current = document.fullscreenElement ?? null
    const isFullscreen = target ? current === target : current !== null
    return {
      isFullscreen,
      supported: isFullscreenSupported(target),
      error,
    }
  }

  private emit(next: FullscreenSnapshot, fireChange = false): void {
    const changed = next.isFullscreen !== this.snapshot.isFullscreen
    if (
      !changed &&
      next.supported === this.snapshot.supported &&
      Object.is(next.error, this.snapshot.error)
    ) {
      return
    }
    this.snapshot = next
    for (const listener of this.listeners) listener()
    if (fireChange && changed) this.onChange?.(next.isFullscreen)
  }

  private readonly handleFullscreenChange = (): void => {
    if (this.disposed) return
    this.emit(this.readSnapshot(null), true)
  }

  private readonly handleFullscreenError = (event: Event): void => {
    // `enter()` reports its own failure from the rejected promise.
    if (this.disposed || this.requesting) return
    this.emit(this.readSnapshot(event), false)
    this.onError?.(event)
  }

  private bind(): void {
    if (this.bound || typeof document === 'undefined') return
    this.bound = true
    document.addEventListener('fullscreenchange', this.handleFullscreenChange)
    document.addEventListener('fullscreenerror', this.handleFullscreenError)
  }

  setOptions(options: FullscreenOptions): void {
    this.getTarget = options.target
    this.onChange = options.onChange
    this.onError = options.onError
    this.emit(this.readSnapshot(this.snapshot.error), false)
  }

  getSnapshot(): FullscreenSnapshot {
    return this.snapshot
  }

  async enter(explicitTarget?: Element | null): Promise<boolean> {
    if (this.disposed || typeof document === 'undefined') return false
    const target = this.resolveTarget(explicitTarget)
    if (!target || !isFullscreenSupported(target)) {
      const error = new Error('Fullscreen API is not supported in this browser.')
      this.emit({ isFullscreen: false, supported: false, error })
      this.onError?.(error)
      return false
    }
    this.requesting = true
    try {
      await target.requestFullscreen()
      if (!this.disposed) this.emit(this.readSnapshot(null), true)
      return true
    } catch (error) {
      if (this.disposed) return false
      this.emit(this.readSnapshot(error))
      this.onError?.(error)
      return false
    } finally {
      this.requesting = false
    }
  }

  async exit(): Promise<boolean> {
    if (this.disposed || typeof document === 'undefined') return false
    if (!document.fullscreenElement) return true
    if (typeof document.exitFullscreen !== 'function') return false
    try {
      await document.exitFullscreen()
      if (!this.disposed) this.emit(this.readSnapshot(null), true)
      return true
    } catch (error) {
      if (this.disposed) return false
      this.emit(this.readSnapshot(error))
      this.onError?.(error)
      return false
    }
  }

  async toggle(explicitTarget?: Element | null): Promise<boolean> {
    return this.snapshot.isFullscreen ? this.exit() : this.enter(explicitTarget)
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
    if (this.bound && typeof document !== 'undefined') {
      document.removeEventListener('fullscreenchange', this.handleFullscreenChange)
      document.removeEventListener('fullscreenerror', this.handleFullscreenError)
      this.bound = false
    }
    this.listeners.clear()
  }
}

export function createFullscreen(options?: FullscreenOptions): FullscreenController {
  return new FullscreenController(options)
}
