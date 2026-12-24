import { render, type JSX } from '@solidjs/web'
import { createEffect, createRoot, createSignal, flush } from 'solid-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStoredPreference } from '../src/hooks.js'

const disposers: Array<() => void> = []

beforeEach(() => {
  try { localStorage.clear() } catch {}
})

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose()
  try { localStorage.clear() } catch {}
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mount(view: () => JSX.Element) {
  const container = document.createElement('div')
  document.body.append(container)
  const dispose = render(view, container)
  disposers.push(dispose)
  flush()
  return { container }
}

describe('Solid useStoredPreference', () => {
  it('synchronizes between components, supports functional updates, and syncs across browser tabs', () => {
    const options = {
      defaultValue: 0,
      parse: (raw: string) => {
        const n = Number(raw)
        if (!Number.isFinite(n)) throw new Error('bad number')
        return n
      },
      serialize: (value: number) => String(value),
    }

    function Counter(props: { label: string }) {
      const [count, setCount] = useStoredPreference('counter-pref', options)
      return (
        <div>
          <output data-label={props.label}>{count()}</output>
          <button
            type="button"
            data-inc={props.label}
            onClick={() => {
              setCount((prev) => prev + 1)
              setCount((prev) => prev + 1)
            }}
          >
            +2
          </button>
        </div>
      )
    }

    const { container } = mount(() => (
      <>
        <Counter label="a" />
        <Counter label="b" />
      </>
    ))

    const outA = container.querySelector('[data-label="a"]')!
    const outB = container.querySelector('[data-label="b"]')!
    expect(outA.textContent).toBe('0')
    expect(outB.textContent).toBe('0')

    container.querySelector<HTMLButtonElement>('[data-inc="a"]')!.click()
    flush()
    expect(outA.textContent).toBe('2')
    expect(outB.textContent).toBe('2')
    expect(localStorage.getItem('counter-pref')).toBe('2')

    localStorage.setItem('counter-pref', '10')
    window.dispatchEvent(new StorageEvent('storage', { key: 'counter-pref', newValue: '10' }))
    flush()
    expect(outA.textContent).toBe('10')
    expect(outB.textContent).toBe('10')
  })

  it('recovers defaultValue on damaged values and tolerates blocked storage', () => {
    localStorage.setItem('theme-pref', 'corrupted-value')

    const parseTheme = (raw: string): 'light' | 'dark' => {
      if (raw === 'light' || raw === 'dark') return raw
      throw new Error('invalid theme')
    }

    function ThemeBadge() {
      const [theme, setTheme] = useStoredPreference<'light' | 'dark'>('theme-pref', {
        defaultValue: 'light',
        parse: parseTheme,
        serialize: (v) => v,
      })
      return (
        <button type="button" onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}>
          {theme()}
        </button>
      )
    }

    const { container } = mount(() => <ThemeBadge />)
    expect(container.querySelector('button')!.textContent).toBe('light')

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    container.querySelector<HTMLButtonElement>('button')!.click()
    flush()
    expect(container.querySelector('button')!.textContent).toBe('dark')
  })

  it('keeps object values referentially stable until the stored text changes', () => {
    localStorage.setItem('layout-pref', '{"columns":2}')
    const seen: Array<{ columns: number }> = []
    let update!: (next: { columns: number }) => void
    const [tick, setTick] = createSignal(0)

    function Layout(props: { tick: number }) {
      const [layout, setLayout] = useStoredPreference('layout-pref', { defaultValue: { columns: 1 } })
      update = setLayout
      createEffect(layout, (value) => { seen.push(value) })
      return <output>{`${props.tick}:${layout().columns}`}</output>
    }

    const { container } = mount(() => <Layout tick={tick()} />)
    const settled = seen.length
    const firstRef = seen.at(-1)
    expect(container.querySelector('output')!.textContent).toBe('0:2')

    setTick(1)
    flush()
    expect(container.querySelector('output')!.textContent).toBe('1:2')
    expect(seen).toHaveLength(settled)

    update({ columns: 3 })
    flush()
    expect(container.querySelector('output')!.textContent).toBe('1:3')
    expect(seen).toHaveLength(settled + 1)
    expect(seen.at(-1)).not.toBe(firstRef)
    expect(seen.at(-1)).toEqual({ columns: 3 })
  })

  it('is safe during SSR and starts from defaultValue before client effects settle', () => {
    localStorage.setItem('sidebar-collapsed', 'true')
    const originalWindow = globalThis.window
    vi.stubGlobal('window', undefined)
    try {
      createRoot((dispose) => {
        const [collapsed] = useStoredPreference('sidebar-collapsed', {
          defaultValue: false,
          parse: (raw) => raw === 'true',
          serialize: (v) => String(v),
        })
        expect(collapsed()).toBe(false)
        dispose()
      })
    } finally {
      vi.stubGlobal('window', originalWindow)
    }

    const container = document.createElement('div')
    document.body.append(container)
    const dispose = render(() => {
      const [collapsed] = useStoredPreference('sidebar-collapsed', {
        defaultValue: false,
        parse: (raw) => raw === 'true',
        serialize: (v) => String(v),
      })
      return <output>{String(collapsed())}</output>
    }, container)
    disposers.push(dispose)
    expect(container.querySelector('output')?.textContent).toBe('true')
  })
})
