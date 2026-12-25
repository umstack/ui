export type MediaDeviceKind = 'camera' | 'microphone'

export type MediaDeviceErrorReason =
  | 'insecure'
  | 'unsupported'
  | 'denied'
  | 'not-found'
  | 'in-use'
  | 'overconstrained'
  | 'aborted'
  | 'unknown'

export interface MediaDeviceError {
  reason: MediaDeviceErrorReason
  name?: string
  message?: string
}

export type MediaStreamRequestResult =
  | { ok: true; stream: MediaStream }
  | { ok: false; error: MediaDeviceError }

/** Optional runtime adapter for camera and microphone access; useful for tests and custom bridges. */
export interface MediaDeviceProvider {
  isSecureContext?: boolean
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>
  enumerateDevices?: () => Promise<MediaDeviceInfo[]>
}

export interface RequestMediaStreamOptions {
  signal?: AbortSignal
  provider?: MediaDeviceProvider
}

const errorNames: Record<string, MediaDeviceErrorReason> = {
  NotAllowedError: 'denied',
  PermissionDeniedError: 'denied',
  SecurityError: 'denied',
  NotFoundError: 'not-found',
  DevicesNotFoundError: 'not-found',
  NotReadableError: 'in-use',
  TrackStartError: 'in-use',
  OverconstrainedError: 'overconstrained',
  ConstraintNotSatisfiedError: 'overconstrained',
  AbortError: 'aborted',
}

/** Maps a `getUserMedia` rejection into a stable reason code. */
export function classifyMediaError(error: unknown): MediaDeviceError {
  if (error && typeof error === 'object') {
    const record = error as { name?: unknown; message?: unknown }
    const name = typeof record.name === 'string' ? record.name : undefined
    const message = typeof record.message === 'string' ? record.message : undefined
    const reason = (name ? errorNames[name] : undefined) ?? 'unknown'
    return { reason, name, message }
  }
  return { reason: 'unknown', message: typeof error === 'string' ? error : undefined }
}

/** Stops every track on a stream. Safe to call repeatedly or with null/undefined. */
export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream || typeof stream.getTracks !== 'function') return
  for (const track of stream.getTracks()) {
    try {
      track.stop()
    } catch {
      // Stopping a detached or fake track must never block cleanup.
    }
  }
}

/** Attaches or detaches a MediaStream on a `<video>` or `<audio>` element. */
export function attachMediaStream(element: HTMLMediaElement | null | undefined, stream: MediaStream | null): void {
  if (!element) return
  const hadStream = 'srcObject' in element && element.srcObject != null
  if ('srcObject' in element && element.srcObject !== stream) {
    element.srcObject = stream
  }
  if (stream) {
    if (!hadStream) {
      try {
        const result = element.play?.()
        if (result && typeof result.catch === 'function') result.catch(() => {})
      } catch {
        // Autoplay policies or jsdom stubs may throw; the stream remains attached.
      }
    }
  } else if (hadStream) {
    try {
      element.pause?.()
    } catch {
      // Ignore unimplemented media pause in headless DOMs.
    }
  }
}

function resolveSecureContext(provider?: MediaDeviceProvider): boolean {
  if (typeof provider?.isSecureContext === 'boolean') return provider.isSecureContext
  if (typeof globalThis.isSecureContext === 'boolean') return globalThis.isSecureContext
  return true
}

function resolveGetUserMedia(provider?: MediaDeviceProvider): ((constraints: MediaStreamConstraints) => Promise<MediaStream>) | undefined {
  if (provider && 'getUserMedia' in provider) return provider.getUserMedia
  const devices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
  if (devices && typeof devices.getUserMedia === 'function') {
    return constraints => devices.getUserMedia(constraints)
  }
  return undefined
}

/**
 * Requests a camera or microphone stream after an explicit user action.
 * Never requests permissions on an insecure page, classifies failures, and immediately stops tracks
 * if `signal` aborts while the browser prompt is still open.
 */
export async function requestMediaStream(
  constraints: MediaStreamConstraints,
  options: RequestMediaStreamOptions = {},
): Promise<MediaStreamRequestResult> {
  const { signal, provider } = options
  if (signal?.aborted) return { ok: false, error: { reason: 'aborted' } }
  if (!resolveSecureContext(provider)) return { ok: false, error: { reason: 'insecure' } }

  const getUserMedia = resolveGetUserMedia(provider)
  if (!getUserMedia) return { ok: false, error: { reason: 'unsupported' } }

  try {
    const stream = await getUserMedia(constraints)
    if (signal?.aborted) {
      stopMediaStream(stream)
      return { ok: false, error: { reason: 'aborted' } }
    }
    return { ok: true, stream }
  } catch (error) {
    if (signal?.aborted) return { ok: false, error: { reason: 'aborted' } }
    return { ok: false, error: classifyMediaError(error) }
  }
}

/**
 * Owns at most one live camera/microphone stream and guarantees every track is stopped
 * on close, replacement, abort, or unmount.
 */
export class MediaDeviceSession {
  private currentStream: MediaStream | null = null
  private currentError: MediaDeviceError | null = null
  private pending: AbortController | undefined
  private disposed = false

  get stream(): MediaStream | null { return this.currentStream }
  get active(): boolean { return this.currentStream !== null }
  get busy(): boolean { return this.pending !== undefined }
  get error(): MediaDeviceError | null { return this.currentError }

  async open(
    constraints: MediaStreamConstraints,
    options: { provider?: MediaDeviceProvider } = {},
  ): Promise<MediaStreamRequestResult> {
    if (this.disposed) return { ok: false, error: { reason: 'aborted' } }
    this.stop()
    const controller = new AbortController()
    this.pending = controller
    this.currentError = null

    const result = await requestMediaStream(constraints, {
      signal: controller.signal,
      provider: options.provider,
    })

    if (this.pending === controller) this.pending = undefined
    if (this.disposed || controller.signal.aborted) {
      if (result.ok) stopMediaStream(result.stream)
      return { ok: false, error: { reason: 'aborted' } }
    }
    if (result.ok) {
      this.currentStream = result.stream
      this.currentError = null
    } else {
      this.currentError = result.error
    }
    return result
  }

  /** Stops any active stream and cancels any pending permission request. */
  stop(): void {
    this.pending?.abort()
    this.pending = undefined
    if (this.currentStream) {
      stopMediaStream(this.currentStream)
      this.currentStream = null
    }
  }

  clearError(): void {
    this.currentError = null
  }

  /** Permanently closes the session for component unmount. */
  dispose(): void {
    this.disposed = true
    this.stop()
    this.currentError = null
  }
}

export function createMediaDeviceSession(): MediaDeviceSession {
  return new MediaDeviceSession()
}

/** Validates image or audio URLs/data URIs and rejects scriptable schemes. */
export function isSafeMediaUrl(value: string, kind: 'image' | 'audio'): boolean {
  const trimmed = value.trim()
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return false
  if (/^(https?:|blob:)/i.test(trimmed)) return true
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) return !trimmed.startsWith('//')
  if (kind === 'image') return /^data:image\/[a-z0-9.+-]+(?:;[a-z0-9=+-]+)*,/i.test(trimmed)
  return /^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=+-]+)*,/i.test(trimmed)
}

/** Reads a File or Blob into a data URL, resolving to `undefined` if aborted or unreadable. */
export function readBlobAsDataUrl(blob: Blob, signal?: AbortSignal): Promise<string | undefined> {
  if (signal?.aborted) return Promise.resolve(undefined)
  return new Promise(resolve => {
    const reader = new FileReader()
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort)
    }
    const onAbort = () => {
      try {
        reader.abort()
      } catch {
        // Ignore abort errors after completion.
      }
      cleanup()
      resolve(undefined)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    reader.addEventListener('load', () => {
      cleanup()
      resolve(typeof reader.result === 'string' ? reader.result : undefined)
    }, { once: true })
    reader.addEventListener('error', () => {
      cleanup()
      resolve(undefined)
    }, { once: true })
    reader.readAsDataURL(blob)
  })
}
