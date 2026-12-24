import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import StoredPreferenceHarness from './StoredPreferenceHarness.svelte'

beforeEach(() => {
  try { localStorage.clear() } catch {}
})

afterEach(() => {
  try { localStorage.clear() } catch {}
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('Svelte useStoredPreference', () => {
  it('synchronizes between consumers, supports functional updates, and syncs across browser tabs', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(StoredPreferenceHarness, { target: container, props: { mode: 'sync' } })
    flushSync()

    const outA = container.querySelector('[data-label="a"]')!
    const outB = container.querySelector('[data-label="b"]')!
    expect(outA.textContent).toBe('0')
    expect(outB.textContent).toBe('0')

    container.querySelector<HTMLButtonElement>('[data-inc="a"]')!.click()
    flushSync()
    expect(outA.textContent).toBe('2')
    expect(outB.textContent).toBe('2')
    expect(localStorage.getItem('counter-pref')).toBe('2')

    localStorage.setItem('counter-pref', '10')
    window.dispatchEvent(new StorageEvent('storage', { key: 'counter-pref', newValue: '10' }))
    flushSync()
    expect(outA.textContent).toBe('10')
    expect(outB.textContent).toBe('10')

    await unmount(app)
  })

  it('recovers defaultValue on damaged values and tolerates blocked storage', async () => {
    localStorage.setItem('theme-pref', 'corrupted-value')
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(StoredPreferenceHarness, { target: container, props: { mode: 'damaged' } })
    flushSync()
    expect(container.querySelector('button')!.textContent).toBe('light')

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    container.querySelector<HTMLButtonElement>('button')!.click()
    flushSync()
    expect(container.querySelector('button')!.textContent).toBe('dark')
    await unmount(app)
  })

  it('keeps object identity until stored text changes and does not go stale on in-place $state or store edits', async () => {
    localStorage.setItem('layout-pref', '{"columns":2}')
    const seen: Array<{ columns: number }> = []
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(StoredPreferenceHarness, {
      target: container,
      props: { mode: 'stability', onSeen: (val) => seen.push(val) },
    })
    flushSync()

    const settled = seen.length
    const firstObj = app.getLayoutValue()
    app.bumpTick()
    flushSync()
    expect(container.querySelector('output')!.textContent).toBe('1:2')
    expect(app.getLayoutValue()).toBe(firstObj)
    expect(seen).toHaveLength(settled)

    // In-place mutation of $state saved via set() updates subscribers.
    app.editDraftAndSave(3)
    flushSync()
    expect(container.querySelector('output')!.textContent).toBe('1:3')
    expect(seen).toHaveLength(settled + 1)

    // In-place edit through Svelte store syntax ($layout.columns = 4) also persists cleanly.
    app.editStoreInPlace(4)
    flushSync()
    expect(container.querySelector('output')!.textContent).toBe('1:4')
    expect(localStorage.getItem('layout-pref')).toBe('{"columns":4}')

    await unmount(app)
  })
})
