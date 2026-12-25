export type ShareStatus = 'idle' | 'sharing' | 'shared' | 'copied' | 'cancelled' | 'error'

export interface SharePayload {
  title?: string
  text?: string
  url?: string
  files?: File[]
}

export interface ShareOptions {
  /** Automatically reset status back to `'idle'` after this delay (ms). Defaults to `2000` (`0` disables). */
  resetDelayMs?: number
  /** Fall back to copying text/URL to clipboard when Web Share is unavailable. Defaults to `true`. */
  fallbackToCopy?: boolean
  /** Custom clipboard text formatter for copy fallback. */
  formatFallbackText?: (payload: SharePayload) => string
  onShare?: (method: 'native' | 'copy', payload: SharePayload) => void
  onCancel?: () => void
  onError?: (error: unknown) => void
}

export interface ShareSnapshot {
  readonly status: ShareStatus
  readonly nativeSupported: boolean
  readonly canCopyFallback: boolean
  readonly error: unknown
}

function defaultFallbackText(payload: SharePayload): string {
  const parts: string[] = []
  if (payload.title) parts.push(payload.title)
  if (payload.text) parts.push(payload.text)
  if (payload.url) parts.push(payload.url)
  return parts.join('\n')
}

function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  return (error as { name?: string }).name === 'AbortError'
}

function detectSupport(): { nativeSupported: boolean; canCopyFallback: boolean } {
  if (typeof navigator === 'undefined') {
    return { nativeSupported: false, canCopyFallback: false }
  }
  const nativeSupported = typeof navigator.share === 'function'
  const canCopyFallback =
    typeof navigator.clipboard?.writeText === 'function' ||
    (typeof document !== 'undefined' && typeof document.execCommand === 'function')
  return { nativeSupported, canCopyFallback }
}

async function copyFallbackText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    await navigator.clipboard.writeText(text)
    return
  }
  if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    const focused = document.activeElement
    document.body.append(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true })
    if (ok) return
  }
  throw new Error('Clipboard copy fallback is unavailable.')
}

/**
 * Triggers the native Web Share sheet when supported and falls back to copying
 * the shareable text/link to the clipboard in browsers without `navigator.share`.
 */
export class ShareController {
  private options: ShareOptions
  private resetTimer: ReturnType<typeof setTimeout> | undefined
  private disposed = false
  private active: Promise<'shared' | 'copied' | 'cancelled' | 'error'> | undefined
  private readonly listeners = new Set<() => void>()
  private snapshot: ShareSnapshot

  constructor(options: ShareOptions = {}) {
    this.options = options
    const support = detectSupport()
    this.snapshot = {
      status: 'idle',
      nativeSupported: support.nativeSupported,
      canCopyFallback: support.canCopyFallback,
      error: null,
    }
  }

  private emit(status: ShareStatus, error: unknown = null): void {
    const support = detectSupport()
    this.snapshot = {
      status,
      nativeSupported: support.nativeSupported,
      canCopyFallback: support.canCopyFallback,
      error,
    }
    for (const listener of this.listeners) listener()
  }

  private scheduleReset(): void {
    this.clearTimer()
    const delay = this.options.resetDelayMs ?? 2000
    if (!Number.isFinite(delay) || delay <= 0) return
    this.resetTimer = setTimeout(() => {
      this.resetTimer = undefined
      if (this.disposed) return
      this.emit('idle', null)
    }, delay)
  }

  private clearTimer(): void {
    if (this.resetTimer !== undefined) {
      clearTimeout(this.resetTimer)
      this.resetTimer = undefined
    }
  }

  setOptions(options: ShareOptions): void {
    this.options = options
  }

  getSnapshot(): ShareSnapshot {
    return this.snapshot
  }

  reset(): void {
    if (this.disposed) return
    this.clearTimer()
    this.emit('idle', null)
  }

  /** Open the share menu. A second call while it is open returns the result of the first. */
  share(payload: SharePayload): Promise<'shared' | 'copied' | 'cancelled' | 'error'> {
    this.active ??= this.start(payload).finally(() => { this.active = undefined })
    return this.active
  }

  private async start(payload: SharePayload): Promise<'shared' | 'copied' | 'cancelled' | 'error'> {
    if (this.disposed) return 'error'
    this.clearTimer()
    this.emit('sharing', null)

    const fallbackEnabled = this.options.fallbackToCopy ?? true
    const hasNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    const canSharePayload = hasNativeShare && (
      !payload.files?.length ||
      typeof navigator.canShare !== 'function' ||
      navigator.canShare(payload)
    )

    if (canSharePayload) {
      try {
        await navigator.share(payload)
        if (this.disposed) return 'shared'
        this.emit('shared', null)
        this.options.onShare?.('native', payload)
        this.scheduleReset()
        return 'shared'
      } catch (error) {
        if (this.disposed) return 'cancelled'
        if (isAbortError(error)) {
          this.emit('cancelled', null)
          this.options.onCancel?.()
          this.scheduleReset()
          return 'cancelled'
        }
        // Only fall back to copy if native share failed with a non-abort error and fallback is enabled
        if (!fallbackEnabled) {
          this.emit('error', error)
          this.options.onError?.(error)
          this.scheduleReset()
          return 'error'
        }
      }
    }

    if (!fallbackEnabled) {
      const error = new Error('Web Share API is not supported in this browser.')
      this.emit('error', error)
      this.options.onError?.(error)
      this.scheduleReset()
      return 'error'
    }

    const fallbackText = (this.options.formatFallbackText ?? defaultFallbackText)(payload)
    if (!fallbackText) {
      const error = new Error('Nothing to copy for share fallback.')
      this.emit('error', error)
      this.options.onError?.(error)
      this.scheduleReset()
      return 'error'
    }

    try {
      await copyFallbackText(fallbackText)
      if (this.disposed) return 'copied'
      this.emit('copied', null)
      this.options.onShare?.('copy', payload)
      this.scheduleReset()
      return 'copied'
    } catch (error) {
      if (this.disposed) return 'error'
      this.emit('error', error)
      this.options.onError?.(error)
      this.scheduleReset()
      return 'error'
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
    this.listeners.clear()
  }
}

export function createShare(options?: ShareOptions): ShareController {
  return new ShareController(options)
}
