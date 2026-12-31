import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createCountdownTimer,
  createCrossTabState,
  createObjectUrl,
  createThrottle,
  createUndoRedo,
  ObjectUrlPool,
} from '../index.js'

class FakeBroadcastChannel {
  static channels = new Map<string, Set<FakeBroadcastChannel>>()
  private readonly listeners = new Set<(event: MessageEvent) => void>()
  closed = false

  constructor(readonly name: string) {
    let set = FakeBroadcastChannel.channels.get(name)
    if (!set) {
      set = new Set()
      FakeBroadcastChannel.channels.set(name, set)
    }
    set.add(this)
  }

  addEventListener(_type: string, listener: (event: MessageEvent) => void): void {
    this.listeners.add(listener)
  }

  removeEventListener(_type: string, listener: (event: MessageEvent) => void): void {
    this.listeners.delete(listener)
  }

  postMessage(data: unknown): void {
    if (this.closed) return
    const peers = FakeBroadcastChannel.channels.get(this.name)
    if (!peers) return
    for (const peer of peers) {
      if (peer === this || peer.closed) continue
      const event = { data } as MessageEvent
      for (const listener of peer.listeners) listener(event)
    }
  }

  close(): void {
    this.closed = true
    FakeBroadcastChannel.channels.get(this.name)?.delete(this)
  }
}

afterEach(() => {
  FakeBroadcastChannel.channels.clear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('UndoRedoController (623)', () => {
  it('groups rapid changes within groupWindowMs and separates edits across pauses or groupKeys', () => {
    let clock = 1000
    const history = createUndoRedo('Початок', {
      limit: 5,
      groupWindowMs: 400,
      now: () => clock,
    })

    // Rapid typing within 400 ms collapses into one undo step
    history.set('Початок 1', { groupKey: 'title' })
    clock = 1200
    history.set('Початок 12', { groupKey: 'title' })
    clock = 1400
    history.set('Початок 123', { groupKey: 'title' })

    expect(history.getSnapshot()).toEqual({
      value: 'Початок 123',
      canUndo: true,
      canRedo: false,
      pastCount: 1,
      futureCount: 0,
    })

    // Different groupKey starts a separate step immediately
    history.set('Початок 123!', { groupKey: 'punctuation' })
    expect(history.getSnapshot().pastCount).toBe(2)

    // Pause longer than groupWindowMs starts a separate step
    clock = 2000
    history.set('Початок 123! Кінець', { groupKey: 'punctuation' })
    expect(history.getSnapshot().pastCount).toBe(3)

    expect(history.undo()).toBe('Початок 123!')
    expect(history.undo()).toBe('Початок 123')
    expect(history.undo()).toBe('Початок')
    expect(history.getSnapshot().canUndo).toBe(false)
    expect(history.getSnapshot().futureCount).toBe(3)

    expect(history.redo()).toBe('Початок 123')
    // New edit clears redo stack
    history.set('Нова гілка')
    expect(history.getSnapshot().canRedo).toBe(false)
    expect(history.getSnapshot().futureCount).toBe(0)
  })

  it('enforces the history limit by dropping the oldest entries', () => {
    let clock = 0
    const history = createUndoRedo(0, { limit: 3, groupWindowMs: 0, now: () => (clock += 1000) })

    for (let i = 1; i <= 6; i += 1) history.set(i)
    expect(history.getSnapshot().value).toBe(6)
    expect(history.getSnapshot().pastCount).toBe(3)

    expect(history.undo()).toBe(5)
    expect(history.undo()).toBe(4)
    expect(history.undo()).toBe(3)
    expect(history.getSnapshot().canUndo).toBe(false)
    expect(history.undo()).toBe(3)
  })
})

describe('CountdownTimerController (641)', () => {
  it('computes remaining time from wall clock so it stays accurate after device sleep', () => {
    vi.useFakeTimers()
    let wallClock = 1_000_000
    const onComplete = vi.fn()
    const countdown = createCountdownTimer({
      durationMs: 30_000,
      intervalMs: 1000,
      now: () => wallClock,
      onComplete,
    })

    countdown.start()
    expect(countdown.getSnapshot()).toMatchObject({ remainingMs: 30_000, running: true, completed: false })

    // Advance 1 second normally
    wallClock += 1000
    vi.advanceTimersByTime(1000)
    expect(countdown.getSnapshot().remainingMs).toBe(29_000)

    // Simulate OS sleep: wall clock jumps 25 seconds while only 1 timer tick fires
    wallClock += 25_000
    vi.advanceTimersByTime(1000)
    expect(countdown.getSnapshot().remainingMs).toBe(4_000)
    expect(onComplete).not.toHaveBeenCalled()

    // Simulate tab waking up past deadline via visibilitychange before next tick
    wallClock += 10_000
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))

    expect(countdown.getSnapshot()).toMatchObject({ remainingMs: 0, running: false, completed: true })
    expect(onComplete).toHaveBeenCalledTimes(1)

    // Subsequent ticks never fire onComplete again
    vi.advanceTimersByTime(5000)
    expect(onComplete).toHaveBeenCalledTimes(1)
    countdown.dispose()
  })

  it('supports pause, resume, reset, and SSR safety', () => {
    vi.useFakeTimers()
    let wallClock = 5000
    const countdown = createCountdownTimer({ durationMs: 10_000, intervalMs: 500, now: () => wallClock })

    countdown.start()
    wallClock += 3500
    countdown.pause()
    expect(countdown.getSnapshot()).toMatchObject({ remainingMs: 6500, running: false })

    // Time passes while paused -> remaining does NOT decrease
    wallClock += 20_000
    vi.advanceTimersByTime(5000)
    expect(countdown.getSnapshot().remainingMs).toBe(6500)

    countdown.resume()
    wallClock += 1500
    vi.advanceTimersByTime(500)
    expect(countdown.getSnapshot().remainingMs).toBe(5000)

    countdown.reset()
    expect(countdown.getSnapshot()).toMatchObject({ remainingMs: 10_000, running: false, completed: false })
    countdown.dispose()

    vi.stubGlobal('window', undefined)
    const ssr = createCountdownTimer({ durationMs: 5000, autoStart: true })
    expect(ssr.getSnapshot().running).toBe(false)
    expect(ssr.getSnapshot().remainingMs).toBe(5000)
    ssr.dispose()
  })
})

describe('CrossTabStateController (642)', () => {
  it('syncs state across tabs via BroadcastChannel including initial sync-request', () => {
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel)
    const tabA = createCrossTabState('theme-preview', { defaultValue: 'light' })
    expect(tabA.getSnapshot().transport).toBe('broadcast-channel')

    tabA.set('dark')

    // Newly opened tab requests current state from existing tab even without persistence
    const tabB = createCrossTabState('theme-preview', { defaultValue: 'light' })
    expect(tabB.getSnapshot().value).toBe('dark')

    tabB.set('high-contrast')
    expect(tabA.getSnapshot().value).toBe('high-contrast')

    tabA.reset()
    expect(tabB.getSnapshot().value).toBe('light')

    tabA.dispose()
    tabB.dispose()
  })

  it('falls back to storage events when BroadcastChannel is unavailable and handles SSR', () => {
    vi.stubGlobal('BroadcastChannel', undefined)
    const tab = createCrossTabState('active-filter', { defaultValue: 'all', persist: true })
    expect(tab.getSnapshot().transport).toBe('storage')

    tab.set('enrolled')
    expect(localStorage.getItem('active-filter')).toBe('"enrolled"')

    // Another tab writes first; the browser then sends the event
    localStorage.setItem('active-filter', '"archived"')
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'active-filter',
      newValue: '"archived"',
    }))
    expect(tab.getSnapshot().value).toBe('archived')

    // Malformed incoming storage value is ignored safely
    localStorage.setItem('active-filter', '{broken')
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'active-filter',
      newValue: '{broken',
    }))
    expect(tab.getSnapshot().value).toBe('archived')
    tab.dispose()

    vi.stubGlobal('window', undefined)
    const ssr = createCrossTabState('ssr-key', { defaultValue: 42 })
    expect(ssr.getSnapshot()).toEqual({ value: 42, transport: 'memory' })
    ssr.dispose()
  })
})

describe('Throttler (645)', () => {
  it('executes leading and trailing calls with latest arguments and cleans up on cancel', () => {
    vi.useFakeTimers()
    const calls: number[] = []
    const throttled = createThrottle((y: number) => calls.push(y), {
      intervalMs: 100,
      leading: true,
      trailing: true,
    })

    throttled.call(10)
    expect(calls).toEqual([10])

    vi.advanceTimersByTime(30)
    throttled.call(20)
    vi.advanceTimersByTime(30)
    throttled.call(30)
    expect(calls).toEqual([10])
    expect(throttled.pending()).toBe(true)

    vi.advanceTimersByTime(40)
    expect(calls).toEqual([10, 30])
    expect(throttled.pending()).toBe(false)

    // Cancel drops pending trailing invocation
    vi.advanceTimersByTime(20)
    throttled.call(40)
    expect(throttled.pending()).toBe(true)
    throttled.cancel()
    vi.advanceTimersByTime(200)
    expect(calls).toEqual([10, 30])
  })

  it('supports leading-only and trailing-only modes plus flush', () => {
    vi.useFakeTimers()
    const leadingCalls: string[] = []
    const leadingOnly = createThrottle((v: string) => leadingCalls.push(v), {
      intervalMs: 100,
      leading: true,
      trailing: false,
    })
    leadingOnly.call('a')
    leadingOnly.call('b')
    vi.advanceTimersByTime(100)
    expect(leadingCalls).toEqual(['a'])
    leadingOnly.call('c')
    expect(leadingCalls).toEqual(['a', 'c'])
    leadingOnly.cancel()

    const trailingCalls: string[] = []
    const trailingOnly = createThrottle((v: string) => trailingCalls.push(v), {
      intervalMs: 100,
      leading: false,
      trailing: true,
    })
    trailingOnly.call('x')
    trailingOnly.call('y')
    expect(trailingCalls).toEqual([])
    trailingOnly.flush()
    expect(trailingCalls).toEqual(['y'])
    trailingOnly.cancel()
  })
})

describe('ObjectUrlController & ObjectUrlPool (646)', () => {
  it('creates an object URL, revokes previous URL on replacement, and frees memory on dispose', () => {
    let counter = 0
    const created: string[] = []
    const revoked: string[] = []
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => {
      const url = `blob:preview-${++counter}`
      created.push(url)
      return url
    })
    URL.revokeObjectURL = vi.fn((url: string) => {
      revoked.push(url)
    })

    try {
      const first = new Blob(['img-1'], { type: 'image/png' })
      const second = new Blob(['img-2'], { type: 'image/png' })

      const ctrl = createObjectUrl(first)
      expect(ctrl.getSnapshot()).toEqual({ url: 'blob:preview-1', supported: true })

      // Same reference does not re-create or revoke
      ctrl.setSource(first)
      expect(created).toEqual(['blob:preview-1'])
      expect(revoked).toEqual([])

      // Replacing source revokes the old URL
      ctrl.setSource(second)
      expect(ctrl.getSnapshot().url).toBe('blob:preview-2')
      expect(revoked).toEqual(['blob:preview-1'])

      // Dispose revokes the active URL
      ctrl.dispose()
      expect(revoked).toEqual(['blob:preview-1', 'blob:preview-2'])

      // Pool syncs a list without churning retained items
      const pool = new ObjectUrlPool()
      const map1 = pool.sync([first, second])
      expect(map1.get(first)).toBe('blob:preview-3')
      expect(map1.get(second)).toBe('blob:preview-4')
      const map2 = pool.sync([second])
      expect(map2.get(second)).toBe('blob:preview-4')
      expect(revoked).toContain('blob:preview-3')
      pool.dispose()
      expect(revoked).toContain('blob:preview-4')
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
    }
  })

  it('is SSR safe when window is undefined', () => {
    vi.stubGlobal('window', undefined)
    const blob = new Blob(['x'])
    const ctrl = createObjectUrl(blob)
    expect(ctrl.getSnapshot()).toEqual({ url: null, supported: false })
    ctrl.dispose()
  })
})
