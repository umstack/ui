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
  /** When the sender's value was written. The latest write wins in every tab. */
  at: number
}

function isCrossTabMessage(data: unknown): data is CrossTabMessage {
  if (!data || typeof data !== 'object') return false
  const message = data as Partial<CrossTabMessage>
  return typeof message.type === 'string' && typeof message.senderId === 'string' && typeof message.at === 'number'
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
  /** Serialized current value, or `null` for the default. Equal text is never applied or sent again. */
  private raw: string | null = null
  private writtenAt = 0
  private writtenBy = ''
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
        this.raw = persisted.raw
      }
    }

    // Client only: on a server the module is shared by the requests of different people.
    if (typeof window !== 'undefined') {
      let bus = sameTabControllers.get(this.channelName)
      if (!bus) {
        bus = new Set()
        sameTabControllers.set(this.channelName, bus)
      }
      bus.add(this.handleSameTabMessage)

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

    // Ask other controllers and tabs for their current value when not already hydrated.
    if (this.raw === null) this.broadcast({ type: 'sync-request', senderId: this.senderId, key: this.key, at: 0 })
  }

  private readFromStorage(): { found: true; value: T; raw: string } | { found: false } {
    if (!this.storage) return { found: false }
    try {
      const raw = this.storage.getItem(this.key)
      if (raw === null) return { found: false }
      return { found: true, value: this.parseFn(raw), raw }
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
      if (this.raw === null) return
      this.broadcast({
        type: 'sync-response',
        senderId: this.writtenBy || this.senderId,
        key: this.key,
        raw: this.raw,
        at: this.writtenAt,
      })
      return
    }

    // Two tabs can write before either hears the other. Both must then choose the same winner.
    if (message.at < this.writtenAt || (message.at === this.writtenAt && message.senderId <= this.writtenBy)) return
    this.writtenAt = message.at
    this.writtenBy = message.senderId
    this.applyRaw(message.type === 'reset' ? null : message.raw ?? null)
  }

  /** Take over a value from another tab without sending it on. */
  private applyRaw(raw: string | null): void {
    if (raw === this.raw) return
    let next = this.defaultValue
    if (raw !== null) {
      try {
        next = this.parseFn(raw)
      } catch {
        // Ignore malformed values from other tabs.
        return
      }
    }
    this.raw = raw
    if (Object.is(this.value, next)) return
    this.value = next
    this.emit()
  }

  private readonly handleSameTabMessage = (message: CrossTabMessage): void => {
    this.applyIncoming(message)
  }

  private readonly handleChannelMessage = (event: MessageEvent): void => {
    if (isCrossTabMessage(event.data)) this.applyIncoming(event.data)
  }

  private readonly handleStorageEvent = (event: StorageEvent): void => {
    if (this.disposed) return
    if (event.key !== null && event.key !== this.key) return
    if (event.storageArea && event.storageArea !== this.storage) return
    // Events arrive late: after two writes at once, only the stored value is the same for every tab.
    let raw = event.newValue
    try {
      if (this.storage) raw = this.storage.getItem(this.key)
    } catch {
      // Use the value from the event when storage has become unreadable.
    }
    this.applyRaw(raw)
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

  /** Record the local write now: a listener may write again before this message is sent. */
  private stamp(type: 'update' | 'reset', raw?: string): CrossTabMessage {
    this.writtenAt = Math.max(Date.now(), this.writtenAt + 1)
    this.writtenBy = this.senderId
    return { type, senderId: this.senderId, key: this.key, raw, at: this.writtenAt }
  }

  getSnapshot(): CrossTabStateSnapshot<T> {
    return this.snapshot
  }

  set(next: T | ((previous: T) => T)): void {
    if (this.disposed) return
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(this.value) : next
    const raw = this.serializeFn(resolved)
    // Nothing new to tell. Without this, tabs that write back what they receive would never stop.
    if (raw === this.raw) return
    const changed = !Object.is(this.value, resolved)
    this.raw = raw
    this.value = resolved
    const message = this.stamp('update', raw)

    if (this.storage && (this.persist || !this.channel)) {
      try {
        this.storage.setItem(this.key, raw)
      } catch {
        // Ignore quota or blocked storage errors.
      }
    }

    if (changed) this.emit()
    this.broadcast(message)
  }

  reset(): void {
    if (this.disposed) return
    const changed = !Object.is(this.value, this.defaultValue)
    this.raw = null
    this.value = this.defaultValue
    const message = this.stamp('reset')

    if (this.storage && (this.persist || !this.channel)) {
      try {
        this.storage.removeItem(this.key)
      } catch {
        // Ignore blocked storage errors.
      }
    }

    if (changed) this.emit()
    this.broadcast(message)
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
