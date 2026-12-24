import { StrictMode, act, useEffect, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStoredPreference } from '../src/hooks.js'

const roots: Root[] = []

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  try { localStorage.clear() } catch {}
})

afterEach(async () => {
  await act(async () => {
    for (const root of roots.splice(0)) root.unmount()
  })
  try { localStorage.clear() } catch {}
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mount() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push(root)
  return {
    container,
    render: (content: ReactNode) =>
      act(async () => {
        root.render(<StrictMode>{content}</StrictMode>)
      }),
  }
}

describe('useStoredPreference', () => {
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

    function Counter({ label }: { label: string }) {
      const [count, setCount] = useStoredPreference('counter-pref', options)
      return (
        <div>
          <output data-label={label}>{count}</output>
          <button
            type="button"
            data-inc={label}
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

    const { container, render } = mount()
    await render(
      <>
        <Counter label="a" />
        <Counter label="b" />
      </>,
    )

    const outA = container.querySelector('[data-label="a"]')!
    const outB = container.querySelector('[data-label="b"]')!
    expect(outA.textContent).toBe('0')
    expect(outB.textContent).toBe('0')

    // Back-to-back functional updates read the latest stored value and sync both components.
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-inc="a"]')!.click()
    })
    expect(outA.textContent).toBe('2')
    expect(outB.textContent).toBe('2')
    expect(localStorage.getItem('counter-pref')).toBe('2')

    // Cross-tab storage event updates both components.
    await act(async () => {
      localStorage.setItem('counter-pref', '10')
      window.dispatchEvent(new StorageEvent('storage', { key: 'counter-pref', newValue: '10' }))
    })
    expect(outA.textContent).toBe('10')
    expect(outB.textContent).toBe('10')
  })

  it('recovers defaultValue on damaged values and tolerates blocked storage', async () => {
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
          {theme}
        </button>
      )
    }

    const { container, render } = mount()
    await render(<ThemeBadge />)
    expect(container.querySelector('button')!.textContent).toBe('light')

    // Simulate blocked localStorage on both getItem and setItem.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    await act(async () => {
      container.querySelector<HTMLButtonElement>('button')!.click()
    })
    expect(container.querySelector('button')!.textContent).toBe('dark')
  })

  it('keeps object values referentially stable until the stored value changes', async () => {
    localStorage.setItem('layout-pref', '{"columns":2}')
    const seen: Array<{ columns: number }> = []
    let update!: (next: { columns: number }) => void

    function Layout({ tick }: { tick: number }) {
      const [layout, setLayout] = useStoredPreference('layout-pref', { defaultValue: { columns: 1 } })
      useEffect(() => { seen.push(layout) }, [layout])
      useEffect(() => { update = setLayout }, [setLayout])
      return <output>{`${tick}:${layout.columns}`}</output>
    }

    const { container, render } = mount()
    await render(<Layout tick={0} />)
    const settled = seen.length
    await render(<Layout tick={1} />)
    expect(container.querySelector('output')!.textContent).toBe('1:2')
    expect(seen).toHaveLength(settled)

    await act(async () => { update({ columns: 3 }) })
    expect(container.querySelector('output')!.textContent).toBe('1:3')
    expect(seen).toHaveLength(settled + 1)
  })

  it('hydrates with defaultValue on the server and reconciles with localStorage without mismatch warnings', async () => {
    localStorage.setItem('sidebar-collapsed', 'true')

    function SidebarPref() {
      const [collapsed] = useStoredPreference('sidebar-collapsed', {
        defaultValue: false,
        parse: (raw) => raw === 'true',
        serialize: (v) => String(v),
      })
      return <output>{String(collapsed)}</output>
    }

    const host = document.createElement('div')
    document.body.append(host)
    const onRecoverableError = vi.fn()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let hydrated: Root | undefined

    try {
      host.innerHTML = renderToString(<SidebarPref />)
      expect(host.querySelector('output')?.textContent).toBe('false')

      await act(async () => {
        hydrated = hydrateRoot(
          host,
          <StrictMode>
            <SidebarPref />
          </StrictMode>,
          { onRecoverableError },
        )
      })
      expect(onRecoverableError).not.toHaveBeenCalled()
      expect(errorSpy).not.toHaveBeenCalled()
      expect(host.querySelector('output')?.textContent).toBe('true')
    } finally {
      await act(async () => { hydrated?.unmount() })
      errorSpy.mockRestore()
      host.remove()
    }
  })
})
