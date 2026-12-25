export type CrossTabTransport = 'broadcast-channel' | 'storage' | 'memory'

export interface CrossTabStateOptions<T> {
  /** Fallback value before sync or on reset. */
  defaultValue: T
  /** Persist updates to `localStorage` in addition to live cross-tab messages. Defaults to `false`. */
  persist?: boolean
  /** Custom BroadcastChannel name. Defaults to `umstack:tab-state:${key}`. */
  channelName?: string
  /** Custom JSON parser. Defaults to `JSON.parse`. */
  parse?: (raw: string) => T
  /** Custom serializer. Defaults to `JSON.stringify`. */
  serialize?: (value: T) => string
  /** Injectable storage for tests or custom backends. Defaults to `window.localStorage`. */
  storage?: Storage | null
}

export interface CrossTabStateSnapshot<T> {
  readonly value: T
  readonly transport: CrossTabTransport
}

interface CrossTabMessage {
  type: 'update' | 'reset' | 'sync-request' | 'sync-response'
  senderId: string
  key: string
  raw?: string
}

// Same-tab bus so multiple controllers on the same key stay synchronized even without storage events.
const sameTabControllers = new Map<string, Set<(message: CrossTabMessage) => void>>()
let senderCounter = 0

function nextSenderId(): string {
  senderCounter += 1
  return `tab-${senderCounter}-${Math.random().toString(36).slice(2, 8)}`
}

function resolveStorage(custom: Storage | null | undefined): Storage | null {
  if (custom === null) return null
  if (custom !== undefined) return custom
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage ?? null
  } catch {
    return null
  }
}

/**
 * Synchronizes state across browser tabs using `BroadcastChannel` when available,
 * falling back to `localStorage` `storage` events (and an in-memory same-tab bus).
 * Tolerates blocked/full storage and is safe during server rendering.
 */
export class CrossTabStateController<T> {
  private readonly key: string
  private readonly defaultValue: T
  private readonly persist: boolean
  private readonly channelName: string
  private readonly parseFn: (raw: string) => T
  private readonly serializeFn: (value: T) => string
  private readonly storage: Storage | null
  private readonly senderId = nextSenderId()
  private readonly listeners = new Set<() => void>()
  private channel: BroadcastChannel | null = null
  private storageBound = false
  private hasExplicitValue = false
  private value: T
  private transport: CrossTabTransport = 'memory'
  private snapshot: CrossTabStateSnapshot<T>
  private disposed = false

  constructor(key: string, options: CrossTabStateOptions<T>) {
    this.key = key
    this.defaultValue = options.defaultValue
    this.persist = Boolean(options.persist)
    this.channelName = options.channelName ?? `umstack:tab-state:${key}`
    this.parseFn = options.parse ?? ((raw: string) => JSON.parse(raw) as T)
    this.serializeFn = options.serialize ?? ((val: T) => JSON.stringify(val))
    this.storage = resolveStorage(options.storage)
    this.value = this.defaultValue

    // Hydrate from persisted storage if enabled.
    if (this.persist && this.storage) {
      const persisted = this.readFromStorage()
      if (persisted.found) {
        this.value = persisted.value
        this.hasExplicitValue = true
      }
    }

    // Bind same-tab bus.
    let bus = sameTabControllers.get(this.channelName)
    if (!bus) {
      bus = new Set()
      sameTabControllers.set(this.channelName, bus)
    }
    bus.add(this.handleSameTabMessage)

    // Bind cross-tab transport on client.
    if (typeof window !== 'undefined') {
      if (typeof BroadcastChannel === 'function') {
        try {
          this.channel = new BroadcastChannel(this.channelName)
          this.channel.addEventListener('message', this.handleChannelMessage)
          this.transport = 'broadcast-channel'
        } catch {
          this.channel = null
        }
      }

      if (!this.channel && this.storage) {
        this.transport = 'storage'
      }

      if (this.storage && (this.persist || !this.channel)) {
        window.addEventListener('storage', this.handleStorageEvent)
        this.storageBound = true
      }
    }

    this.snapshot = { value: this.value, transport: this.transport }

    // Ask already-open tabs for their current value when not already hydrated.
    if (this.channel && !this.hasExplicitValue) {
      try {
        this.channel.postMessage({
          type: 'sync-request',
          senderId: this.senderId,
          key: this.key,
        } satisfies CrossTabMessage)
      } catch {
        // Ignore closed channel errors.
      }
    }
  }

  private readFromStorage(): { found: true; value: T } | { found: false } {
    if (!this.storage) return { found: false }
    try {
      const raw = this.storage.getItem(this.key)
      if (raw === null) return { found: false }
      return { found: true, value: this.parseFn(raw) }
    } catch {
      return { found: false }
    }
  }

  private emit(): void {
    this.snapshot = { value: this.value, transport: this.transport }
    for (const listener of this.listeners) listener()
  }

  private applyIncoming(message: CrossTabMessage): void {
    if (this.disposed || message.senderId === this.senderId || message.key !== this.key) return

    if (message.type === 'sync-request') {
      if (!this.hasExplicitValue || !this.channel) return
      try {
        this.channel.postMessage({
          type: 'sync-response',
          senderId: this.senderId,
          key: this.key,
          raw: this.serializeFn(this.value),
        } satisfies CrossTabMessage)
      } catch {
        // Ignore serialization or channel errors.
      }
      return
    }

    if (message.type === 'reset') {
      this.hasExplicitValue = false
      if (!Object.is(this.value, this.defaultValue)) {
        this.value = this.defaultValue
        this.emit()
      }
      return
    }

    if ((message.type === 'update' || message.type === 'sync-response') && message.raw !== undefined) {
      try {
        const parsed = this.parseFn(message.raw)
        this.hasExplicitValue = true
        if (!Object.is(this.value, parsed)) {
          this.value = parsed
          this.emit()
        }
      } catch {
        // Ignore malformed messages from other tabs.
      }
    }
  }

  private readonly handleSameTabMessage = (message: CrossTabMessage): void => {
    this.applyIncoming(message)
  }

  private readonly handleChannelMessage = (event: MessageEvent): void => {
    const data = event.data as CrossTabMessage | null
    if (!data || typeof data !== 'object') return
    this.applyIncoming(data)
  }

  private readonly handleStorageEvent = (event: StorageEvent): void => {
    if (this.disposed) return
    if (event.key !== null && event.key !== this.key) return
    if (event.newValue === null) {
      this.hasExplicitValue = false
      if (!Object.is(this.value, this.defaultValue)) {
        this.value = this.defaultValue
        this.emit()
      }
      return
    }
    try {
      const parsed = this.parseFn(event.newValue)
      this.hasExplicitValue = true
      if (!Object.is(this.value, parsed)) {
        this.value = parsed
        this.emit()
      }
    } catch {
      // Ignore malformed storage values.
    }
  }

  private broadcast(message: CrossTabMessage): void {
    const bus = sameTabControllers.get(this.channelName)
    if (bus) {
      for (const receiver of bus) receiver(message)
    }
    if (this.channel) {
      try {
        this.channel.postMessage(message)
      } catch {
        // Ignore channel errors.
      }
    }
  }

  getSnapshot(): CrossTabStateSnapshot<T> {
    return this.snapshot
  }

  set(next: T | ((previous: T) => T)): void {
    if (this.disposed) return
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(this.value) : next
    const raw = this.serializeFn(resolved)
    this.hasExplicitValue = true
    const changed = !Object.is(this.value, resolved)
    this.value = resolved

    if (this.storage && (this.persist || !this.channel)) {
      try {
        this.storage.setItem(this.key, raw)
      } catch {
        // Ignore quota or blocked storage errors.
      }
    }

    if (changed) this.emit()
    this.broadcast({
      type: 'update',
      senderId: this.senderId,
      key: this.key,
      raw,
    })
  }

  reset(): void {
    if (this.disposed) return
    this.hasExplicitValue = false
    const changed = !Object.is(this.value, this.defaultValue)
    this.value = this.defaultValue

    if (this.storage && (this.persist || !this.channel)) {
      try {
        this.storage.removeItem(this.key)
      } catch {
        // Ignore blocked storage errors.
      }
    }

    if (changed) this.emit()
    this.broadcast({
      type: 'reset',
      senderId: this.senderId,
      key: this.key,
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
    const bus = sameTabControllers.get(this.channelName)
    if (bus) {
      bus.delete(this.handleSameTabMessage)
      if (bus.size === 0) sameTabControllers.delete(this.channelName)
    }
    if (this.channel) {
      this.channel.removeEventListener('message', this.handleChannelMessage)
      this.channel.close()
      this.channel = null
    }
    if (this.storageBound && typeof window !== 'undefined') {
      window.removeEventListener('storage', this.handleStorageEvent)
      this.storageBound = false
    }
    this.listeners.clear()
  }
}

export function createCrossTabState<T>(
  key: string,
  options: CrossTabStateOptions<T>,
): CrossTabStateController<T> {
  return new CrossTabStateController(key, options)
}
