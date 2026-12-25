export type ConnectionQuality = 'offline' | 'slow' | 'good' | 'unknown'
export type EffectiveConnectionType = 'slow-2g' | '2g' | '3g' | '4g' | 'unknown'

export interface NetworkInformationLike extends EventTarget {
  readonly effectiveType?: string
  readonly saveData?: boolean
  readonly downlink?: number
  readonly rtt?: number
}

export interface NetworkStatusOptions {
  /** RTT threshold (ms) at or above which a connection is classified as `'slow'`. Defaults to `400`. */
  slowRttMs?: number
  /** Downlink threshold (Mbps) at or below which a connection is classified as `'slow'`. Defaults to `0.7`. */
  slowDownlinkMbps?: number
}

export interface NetworkStatusSnapshot {
  /** `navigator.onLine`, or `null` during SSR when `navigator` is absent. */
  readonly online: boolean | null
  /** `'offline'` when offline, `'slow'` or `'good'` when Network Information API exists, `'unknown'` otherwise. */
  readonly quality: ConnectionQuality
  readonly effectiveType: EffectiveConnectionType
  readonly saveData: boolean | null
  readonly downlink: number | null
  readonly rtt: number | null
  /** True only when the browser exposes `navigator.connection` (Network Information API). */
  readonly connectionSupported: boolean
}

function getConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike
    mozConnection?: NetworkInformationLike
    webkitConnection?: NetworkInformationLike
  }
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null
}

function normalizeEffectiveType(value: unknown): EffectiveConnectionType {
  if (value === 'slow-2g' || value === '2g' || value === '3g' || value === '4g') return value
  return 'unknown'
}

export function readNetworkStatus(options: NetworkStatusOptions = {}): NetworkStatusSnapshot {
  const slowRttMs = options.slowRttMs ?? 400
  const slowDownlinkMbps = options.slowDownlinkMbps ?? 0.7

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      online: null,
      quality: 'unknown',
      effectiveType: 'unknown',
      saveData: null,
      downlink: null,
      rtt: null,
      connectionSupported: false,
    }
  }

  const online = typeof navigator.onLine === 'boolean' ? navigator.onLine : null
  const connection = getConnection()
  const connectionSupported = connection !== null
  const effectiveType = connection ? normalizeEffectiveType(connection.effectiveType) : 'unknown'
  const saveData = connection && typeof connection.saveData === 'boolean' ? connection.saveData : null
  const downlink = connection && typeof connection.downlink === 'number' && Number.isFinite(connection.downlink)
    ? connection.downlink
    : null
  const rtt = connection && typeof connection.rtt === 'number' && Number.isFinite(connection.rtt)
    ? connection.rtt
    : null

  let quality: ConnectionQuality
  if (online === false) {
    quality = 'offline'
  } else if (!connection) {
    // Honest "unknown": Safari and Firefox do not expose navigator.connection.
    quality = 'unknown'
  } else if (
    saveData === true ||
    effectiveType === 'slow-2g' ||
    effectiveType === '2g' ||
    (rtt !== null && rtt >= slowRttMs) ||
    (downlink !== null && downlink > 0 && downlink <= slowDownlinkMbps)
  ) {
    quality = 'slow'
  } else if (effectiveType !== 'unknown' || rtt !== null || downlink !== null) {
    quality = 'good'
  } else {
    quality = 'unknown'
  }

  return {
    online,
    quality,
    effectiveType,
    saveData,
    downlink,
    rtt,
    connectionSupported,
  }
}

function snapshotsEqual(a: NetworkStatusSnapshot, b: NetworkStatusSnapshot): boolean {
  return (
    a.online === b.online &&
    a.quality === b.quality &&
    a.effectiveType === b.effectiveType &&
    a.saveData === b.saveData &&
    a.downlink === b.downlink &&
    a.rtt === b.rtt &&
    a.connectionSupported === b.connectionSupported
  )
}

/**
 * Observes `online`/`offline` and `navigator.connection` where available,
 * honestly reporting `quality: 'unknown'` in browsers without the Network Information API.
 */
export class NetworkStatusController {
  private readonly options: NetworkStatusOptions
  private readonly listeners = new Set<() => void>()
  private connection: NetworkInformationLike | null = null
  private snapshot: NetworkStatusSnapshot
  private bound = false
  private disposed = false

  constructor(options: NetworkStatusOptions = {}) {
    this.options = options
    this.snapshot = readNetworkStatus(options)
    if (typeof window !== 'undefined') {
      this.bind()
    }
  }

  private readonly handleUpdate = (): void => {
    if (this.disposed) return
    const next = readNetworkStatus(this.options)
    if (snapshotsEqual(this.snapshot, next)) return
    this.snapshot = next
    for (const listener of this.listeners) listener()
  }

  private bind(): void {
    if (this.bound || typeof window === 'undefined') return
    this.bound = true
    window.addEventListener('online', this.handleUpdate)
    window.addEventListener('offline', this.handleUpdate)
    this.connection = getConnection()
    this.connection?.addEventListener?.('change', this.handleUpdate)
  }

  getSnapshot(): NetworkStatusSnapshot {
    return this.snapshot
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
    if (this.bound && typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleUpdate)
      window.removeEventListener('offline', this.handleUpdate)
      this.connection?.removeEventListener?.('change', this.handleUpdate)
      this.connection = null
      this.bound = false
    }
    this.listeners.clear()
  }
}

export function createNetworkStatus(options?: NetworkStatusOptions): NetworkStatusController {
  return new NetworkStatusController(options)
}
