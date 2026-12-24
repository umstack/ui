import '@angular/compiler'
import {
  Component,
  createComponent,
  createEnvironmentInjector,
  effect,
  provideZonelessChangeDetection,
  runInInjectionContext,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { injectStoredPreference } from '../dist/hooks.js'

const cleanups: Array<() => void> = []

beforeEach(() => {
  try { localStorage.clear() } catch {}
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  try { localStorage.clear() } catch {}
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  app.tick()
  await Promise.resolve()
  app.tick()
  cleanups.push(() => {
    ref.destroy()
    app.destroy()
  })
  return { app, host, ref }
}

describe('Angular injectStoredPreference', () => {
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

    class CounterA {
      readonly pref = injectStoredPreference('counter-pref', options)
      incTwo() {
        this.pref.set((prev) => prev + 1)
        this.pref.set((prev) => prev + 1)
      }
    }
    Component({
      selector: 'app-counter-a',
      standalone: true,
      template: `<output data-label="a">{{ pref.value() }}</output><button type="button" data-inc="a" (click)="incTwo()">+2</button>`,
    })(CounterA)

    class CounterB {
      readonly pref = injectStoredPreference('counter-pref', options)
    }
    Component({
      selector: 'app-counter-b',
      standalone: true,
      template: `<output data-label="b">{{ pref.value() }}</output>`,
    })(CounterB)

    class Host {}
    Component({
      standalone: true,
      imports: [CounterA, CounterB],
      template: `<app-counter-a /><app-counter-b />`,
    })(Host)

    const { app, host } = await render(Host)
    const outA = host.querySelector('[data-label="a"]')!
    const outB = host.querySelector('[data-label="b"]')!
    expect(outA.textContent).toBe('0')
    expect(outB.textContent).toBe('0')

    host.querySelector<HTMLButtonElement>('[data-inc="a"]')!.click()
    app.tick()
    expect(outA.textContent).toBe('2')
    expect(outB.textContent).toBe('2')
    expect(localStorage.getItem('counter-pref')).toBe('2')

    localStorage.setItem('counter-pref', '10')
    window.dispatchEvent(new StorageEvent('storage', { key: 'counter-pref', newValue: '10' }))
    app.tick()
    expect(outA.textContent).toBe('10')
    expect(outB.textContent).toBe('10')
  })

  it('recovers defaultValue on damaged values and tolerates blocked storage', async () => {
    localStorage.setItem('theme-pref', 'corrupted-value')

    const parseTheme = (raw: string): 'light' | 'dark' => {
      if (raw === 'light' || raw === 'dark') return raw
      throw new Error('invalid theme')
    }

    class ThemeBadge {
      readonly theme = injectStoredPreference<'light' | 'dark'>('theme-pref', {
        defaultValue: 'light',
        parse: parseTheme,
        serialize: (v) => v,
      })
      toggle() {
        this.theme.set((prev) => (prev === 'light' ? 'dark' : 'light'))
      }
    }
    Component({
      standalone: true,
      template: `<button type="button" (click)="toggle()">{{ theme.value() }}</button>`,
    })(ThemeBadge)

    const { app, host } = await render(ThemeBadge)
    expect(host.querySelector('button')!.textContent).toBe('light')

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    host.querySelector<HTMLButtonElement>('button')!.click()
    app.tick()
    expect(host.querySelector('button')!.textContent).toBe('dark')
  })

  it('keeps object values referentially stable until the stored text changes', async () => {
    localStorage.setItem('layout-pref', '{"columns":2}')
    const seen: Array<{ columns: number }> = []

    class Layout {
      readonly tick = signal(0)
      readonly layout = injectStoredPreference('layout-pref', { defaultValue: { columns: 1 } })
      constructor() {
        effect(() => {
          seen.push(this.layout.value())
        })
      }
    }
    Component({
      standalone: true,
      template: `<output>{{ tick() }}:{{ layout.value().columns }}</output>`,
    })(Layout)

    const { app, host, ref } = await render(Layout)
    const settled = seen.length
    const firstRef = seen.at(-1)
    expect(host.querySelector('output')!.textContent).toBe('0:2')

    ref.instance.tick.set(1)
    app.tick()
    expect(host.querySelector('output')!.textContent).toBe('1:2')
    expect(seen).toHaveLength(settled)

    ref.instance.layout.set({ columns: 3 })
    app.tick()
    expect(host.querySelector('output')!.textContent).toBe('1:3')
    expect(seen).toHaveLength(settled + 1)
    expect(seen.at(-1)).not.toBe(firstRef)
    expect(seen.at(-1)).toEqual({ columns: 3 })
  })

  it('is safe during SSR when browser globals are unavailable', async () => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const injector = createEnvironmentInjector([], app.injector)
    vi.stubGlobal('document', undefined)
    vi.stubGlobal('window', undefined)
    try {
      runInInjectionContext(injector, () => {
        const pref = injectStoredPreference('sidebar-collapsed', {
          defaultValue: false,
          parse: (raw) => raw === 'true',
          serialize: (v) => String(v),
        })
        expect(pref.value()).toBe(false)
      })
    } finally {
      vi.unstubAllGlobals()
      injector.destroy()
      app.destroy()
    }
  })
})
