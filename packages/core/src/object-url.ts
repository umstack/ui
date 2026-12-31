export type ObjectUrlSource = Blob | MediaSource | null | undefined

export interface ObjectUrlSnapshot {
  readonly url: string | null
  readonly supported: boolean
}

function canCreateObjectUrl(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function' &&
    typeof URL.revokeObjectURL === 'function'
  )
}

function safeRevoke(url: string | null): void {
  if (!url || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return
  try {
    URL.revokeObjectURL(url)
  } catch {
    // Ignore revoke errors in constrained environments.
  }
}

/**
 * Creates an object URL for a Blob/File/MediaSource preview and guarantees the
 * previous URL is revoked on source replacement or disposal. Safe during SSR.
 */
export class ObjectUrlController {
  private source: ObjectUrlSource = null
  private url: string | null = null
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: ObjectUrlSnapshot

  constructor(initialSource?: ObjectUrlSource) {
    const supported = canCreateObjectUrl()
    this.snapshot = { url: null, supported }
    if (initialSource !== undefined && initialSource !== null) {
      this.setSource(initialSource, false)
    }
  }

  private emit(): void {
    const supported = canCreateObjectUrl()
    if (this.snapshot.url === this.url && this.snapshot.supported === supported) return
    this.snapshot = { url: this.url, supported }
    for (const listener of this.listeners) listener()
  }

  getSnapshot(): ObjectUrlSnapshot {
    return this.snapshot
  }

  setSource(next: ObjectUrlSource, notify = true): string | null {
    if (this.disposed) return null
    const normalized = next ?? null
    if (normalized === this.source && (normalized === null || this.url !== null)) {
      return this.url
    }

    const previousUrl = this.url
    this.source = normalized
    this.url = null

    if (normalized !== null && canCreateObjectUrl()) {
      this.url = URL.createObjectURL(normalized)
    }

    if (previousUrl) safeRevoke(previousUrl)

    if (notify) {
      this.emit()
    } else {
      this.snapshot = { url: this.url, supported: canCreateObjectUrl() }
    }
    return this.url
  }

  revoke(): void {
    this.setSource(null)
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
    const previousUrl = this.url
    this.url = null
    this.source = null
    if (previousUrl) safeRevoke(previousUrl)
    this.listeners.clear()
  }
}

/**
 * Manages object URLs for collections of preview files/blobs, reusing URLs for
 * unchanged objects and revoking removed entries automatically.
 */
export class ObjectUrlPool {
  private readonly entries = new Map<Blob | MediaSource, string>()

  acquire(source: Blob | MediaSource): string | null {
    const existing = this.entries.get(source)
    if (existing !== undefined) return existing
    if (!canCreateObjectUrl()) return null
    const url = URL.createObjectURL(source)
    this.entries.set(source, url)
    return url
  }

  release(source: Blob | MediaSource): void {
    const existing = this.entries.get(source)
    if (existing === undefined) return
    this.entries.delete(source)
    safeRevoke(existing)
  }

  /** Synchronize the pool to exactly `sources`, revoking any removed entries. */
  sync(sources: Iterable<Blob | MediaSource>): Map<Blob | MediaSource, string> {
    const keep = new Set<Blob | MediaSource>()
    const result = new Map<Blob | MediaSource, string>()
    for (const source of sources) {
      keep.add(source)
      const url = this.acquire(source)
      if (url !== null) result.set(source, url)
    }
    for (const [source, url] of Array.from(this.entries.entries())) {
      if (!keep.has(source)) {
        this.entries.delete(source)
        safeRevoke(url)
      }
    }
    return result
  }

  dispose(): void {
    for (const url of this.entries.values()) safeRevoke(url)
    this.entries.clear()
  }
}

export function createObjectUrl(initialSource?: ObjectUrlSource): ObjectUrlController {
  return new ObjectUrlController(initialSource)
}
