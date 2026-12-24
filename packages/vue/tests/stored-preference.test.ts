import { createApp, createSSRApp, defineComponent, h, nextTick, ref, watch } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStoredPreference } from '../src/hooks.js'

beforeEach(() => {
  try { localStorage.clear() } catch {}
})

afterEach(() => {
  try { localStorage.clear() } catch {}
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('Vue useStoredPreference', () => {
  it('synchronizes between components, supports functional updates, and syncs across browser tabs', async () => {
    const options = {
      defaultValue: 0,
      parse: (raw: string) => {
        const n = Number(raw)
        if (!Number.isFinite(n)) throw new Error('bad number')
        return n
      },
      serialize: (value: number) => String(value),
    }

    const Counter = defineComponent({
      props: { label: { type: String, required: true } },
      setup(props) {
        const { value: count, setValue: setCount } = useStoredPreference('counter-pref', options)
        return () => h('div', [
          h('output', { 'data-label': props.label }, String(count.value)),
          h('button', {
            type: 'button',
            'data-inc': props.label,
            onClick: () => {
              setCount((prev) => prev + 1)
              setCount((prev) => prev + 1)
            },
          }, '+2'),
        ])
      },
    })

    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({
      render: () => h('div', [h(Counter, { label: 'a' }), h(Counter, { label: 'b' })]),
    })
    app.mount(container)
    await nextTick()

    const outA = container.querySelector('[data-label="a"]')!
    const outB = container.querySelector('[data-label="b"]')!
    expect(outA.textContent).toBe('0')
    expect(outB.textContent).toBe('0')

    container.querySelector<HTMLButtonElement>('[data-inc="a"]')!.click()
    await nextTick()
    expect(outA.textContent).toBe('2')
    expect(outB.textContent).toBe('2')
    expect(localStorage.getItem('counter-pref')).toBe('2')

    localStorage.setItem('counter-pref', '10')
    window.dispatchEvent(new StorageEvent('storage', { key: 'counter-pref', newValue: '10' }))
    await nextTick()
    expect(outA.textContent).toBe('10')
    expect(outB.textContent).toBe('10')

    app.unmount()
  })

  it('recovers defaultValue on damaged values and tolerates blocked storage', async () => {
    localStorage.setItem('theme-pref', 'corrupted-value')

    const parseTheme = (raw: string): 'light' | 'dark' => {
      if (raw === 'light' || raw === 'dark') return raw
      throw new Error('invalid theme')
    }

    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({
      setup() {
        const { value: theme, setValue: setTheme } = useStoredPreference<'light' | 'dark'>('theme-pref', {
          defaultValue: 'light',
          parse: parseTheme,
          serialize: (v) => v,
        })
        return () => h('button', {
          type: 'button',
          onClick: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
        }, theme.value)
      },
    })
    app.mount(container)
    await nextTick()
    expect(container.querySelector('button')!.textContent).toBe('light')

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    container.querySelector<HTMLButtonElement>('button')!.click()
    await nextTick()
    expect(container.querySelector('button')!.textContent).toBe('dark')
    app.unmount()
  })

  it('keeps object identity until stored text changes and does not go stale on in-place ref edits', async () => {
    localStorage.setItem('layout-pref', '{"columns":2}')
    const seen: Array<{ columns: number }> = []
    const tick = ref(0)
    const draft = ref({ columns: 2 })
    let update!: (next: { columns: number }) => void
    let prefRef!: ReturnType<typeof useStoredPreference<{ columns: number }>>

    const Layout = defineComponent({
      props: { tick: { type: Number, required: true } },
      setup(props) {
        prefRef = useStoredPreference('layout-pref', () => ({
          defaultValue: { columns: 1 },
          // Inline parse on every getter call must not re-parse unchanged raw text.
          parse: (raw: string) => JSON.parse(raw) as { columns: number },
        }))
        watch(prefRef.value, (val) => { seen.push(val) }, { immediate: true })
        update = prefRef.setValue
        return () => h('output', `${props.tick}:${prefRef.value.value.columns}`)
      },
    })

    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({ render: () => h(Layout, { tick: tick.value }) })
    app.mount(container)
    await nextTick()

    const settled = seen.length
    const firstObj = prefRef.value.value
    tick.value = 1
    await nextTick()
    expect(container.querySelector('output')!.textContent).toBe('1:2')
    expect(prefRef.value.value).toBe(firstObj)
    expect(seen).toHaveLength(settled)

    // In-place mutation of a Vue ref saved through setValue updates subscribers cleanly.
    draft.value.columns = 3
    update(draft.value)
    await nextTick()
    expect(container.querySelector('output')!.textContent).toBe('1:3')
    expect(seen).toHaveLength(settled + 1)

    // In-place edit of the returned object followed by writable ref assignment also persists.
    const current = prefRef.value.value
    current.columns = 4
    prefRef.value.value = current
    await nextTick()
    expect(container.querySelector('output')!.textContent).toBe('1:4')
    expect(localStorage.getItem('layout-pref')).toBe('{"columns":4}')

    app.unmount()
  })

  it('hydrates with defaultValue on the server and reconciles with localStorage without mismatch warnings', async () => {
    localStorage.setItem('sidebar-collapsed', 'true')
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const host = document.createElement('div')
    document.body.append(host)

    const createRoot = () => createSSRApp({
      setup() {
        const { value: collapsed } = useStoredPreference('sidebar-collapsed', {
          defaultValue: false,
          parse: (raw) => raw === 'true',
          serialize: (v) => String(v),
        })
        return () => h('output', String(collapsed.value))
      },
    })

    const html = await renderToString(createRoot())
    host.innerHTML = html
    expect(host.querySelector('output')?.textContent).toBe('false')

    const hydrated = createRoot()
    hydrated.mount(host)
    await nextTick()
    expect(warnSpy).not.toHaveBeenCalled()
    expect(host.querySelector('output')?.textContent).toBe('true')
    hydrated.unmount()
  })
})
