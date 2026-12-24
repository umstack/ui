export interface StoredPreferenceOptions<T> {
  defaultValue: T
  parse?: (raw: string) => T
  serialize?: (value: T) => string
}

export interface StoredPreferenceStore {
  getSnapshot: () => string | null
  getServerSnapshot: () => null
  subscribe: (listener: () => void) => () => void
  set: (serialized: string) => void
  remove: () => void
}

const volatileValues = new Map<string, string>()
const keyListeners = new Map<string, Set<() => void>>()
let storageAbort: AbortController | undefined
let activeSubscribers = 0

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

function readRaw(key: string): string | null {
  const volatile = volatileValues.get(key)
  if (volatile !== undefined) return volatile
  const storage = getStorage()
  if (!storage) return null
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function notifyKey(key: string): void {
  const listeners = keyListeners.get(key)
  if (!listeners) return
  for (const listener of listeners) listener()
}

function notifyAllKeys(): void {
  for (const listeners of keyListeners.values()) {
    for (const listener of listeners) listener()
  }
}

function ensureStorageListener(): void {
  if (storageAbort || typeof window === 'undefined') return
  storageAbort = new AbortController()
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key === null) {
      volatileValues.clear()
      notifyAllKeys()
      return
    }
    volatileValues.delete(event.key)
    notifyKey(event.key)
  }, { signal: storageAbort.signal })
}

function releaseStorageListenerIfIdle(): void {
  if (activeSubscribers > 0 || !storageAbort) return
  storageAbort.abort()
  storageAbort = undefined
}

export function parseStoredPreference<T>(
  raw: string | null,
  defaultValue: T,
  parse?: (raw: string) => T,
): T {
  if (raw === null) return defaultValue
  try {
    return parse ? parse(raw) : (JSON.parse(raw) as T)
  } catch {
    return defaultValue
  }
}

export function serializeStoredPreference<T>(
  value: T,
  serialize?: (value: T) => string,
): string {
  return serialize ? serialize(value) : JSON.stringify(value)
}

/**
 * Framework-free preference store backed by localStorage with an in-memory fallback
 * when storage is unavailable or throws, plus same-tab and cross-tab synchronization.
 */
export function createStoredPreference(key: string): StoredPreferenceStore {
  return {
    getSnapshot: () => readRaw(key),
    getServerSnapshot: () => null,
    subscribe(listener: () => void): () => void {
      let listeners = keyListeners.get(key)
      if (!listeners) {
        listeners = new Set()
        keyListeners.set(key, listeners)
      }
      listeners.add(listener)
      activeSubscribers += 1
      ensureStorageListener()

      return () => {
        const current = keyListeners.get(key)
        if (!current || !current.delete(listener)) return
        if (current.size === 0) keyListeners.delete(key)
        activeSubscribers -= 1
        releaseStorageListenerIfIdle()
      }
    },
    set(serialized: string): void {
      if (serialized === readRaw(key)) return
      const storage = getStorage()
      if (storage) {
        try {
          storage.setItem(key, serialized)
          volatileValues.delete(key)
        } catch {
          volatileValues.set(key, serialized)
        }
      } else {
        volatileValues.set(key, serialized)
      }
      notifyKey(key)
    },
    remove(): void {
      if (readRaw(key) === null) return
      volatileValues.delete(key)
      const storage = getStorage()
      if (storage) {
        try {
          storage.removeItem(key)
        } catch {
          // Ignore blocked storage on removal.
        }
      }
      notifyKey(key)
    },
  }
}
