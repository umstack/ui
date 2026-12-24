import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createStoredPreference,
  parseStoredPreference,
  serializeStoredPreference,
} from '../stored-preference.js'

afterEach(() => {
  try { localStorage.clear() } catch {}
  vi.restoreAllMocks()
})

describe('createStoredPreference', () => {
  it('reads, writes, synchronizes across subscribers and storage events, and cleans up listeners', () => {
    const a = createStoredPreference('pref-theme')
    const b = createStoredPreference('pref-theme')
    const other = createStoredPreference('pref-other')

    expect(a.getServerSnapshot()).toBeNull()
    expect(a.getSnapshot()).toBeNull()

    const onA = vi.fn()
    const onB = vi.fn()
    const onOther = vi.fn()
    const unsubA = a.subscribe(onA)
    const unsubB = b.subscribe(onB)
    const unsubOther = other.subscribe(onOther)

    a.set('dark')
    expect(b.getSnapshot()).toBe('dark')
    expect(onA).toHaveBeenCalledTimes(1)
    expect(onB).toHaveBeenCalledTimes(1)
    expect(onOther).not.toHaveBeenCalled()

    // Writing the same value does not re-notify.
    a.set('dark')
    expect(onA).toHaveBeenCalledTimes(1)

    // Cross-tab storage event notifies matching key only.
    localStorage.setItem('pref-theme', 'light')
    window.dispatchEvent(new StorageEvent('storage', { key: 'pref-theme', newValue: 'light' }))
    expect(a.getSnapshot()).toBe('light')
    expect(onA).toHaveBeenCalledTimes(2)
    expect(onOther).not.toHaveBeenCalled()

    // Storage clear (key: null) notifies all keys.
    localStorage.clear()
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    expect(a.getSnapshot()).toBeNull()
    expect(onA).toHaveBeenCalledTimes(3)
    expect(onOther).toHaveBeenCalledTimes(1)

    unsubA()
    unsubB()
    unsubOther()
  })

  it('tolerates blocked localStorage by falling back to volatile in-memory storage', () => {
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })

    const a = createStoredPreference('blocked-key')
    const b = createStoredPreference('blocked-key')
    const onB = vi.fn()
    const unsub = b.subscribe(onB)

    expect(a.getSnapshot()).toBeNull()
    a.set('saved-in-memory')
    expect(a.getSnapshot()).toBe('saved-in-memory')
    expect(b.getSnapshot()).toBe('saved-in-memory')
    expect(onB).toHaveBeenCalledOnce()

    a.remove()
    expect(a.getSnapshot()).toBeNull()
    unsub()
    getSpy.mockRestore()
    setSpy.mockRestore()
  })

  it('recovers defaultValue on missing or damaged values', () => {
    expect(parseStoredPreference(null, 'system')).toBe('system')
    expect(parseStoredPreference('{bad-json', { count: 0 })).toEqual({ count: 0 })
    expect(parseStoredPreference('{"count":3}', { count: 0 })).toEqual({ count: 3 })
    expect(
      parseStoredPreference('invalid', 10, (raw) => {
        const parsed = Number(raw)
        if (!Number.isFinite(parsed)) throw new Error('NaN')
        return parsed
      }),
    ).toBe(10)
    expect(serializeStoredPreference({ a: 1 })).toBe('{"a":1}')
  })
})
