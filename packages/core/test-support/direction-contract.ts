import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

export interface DirectionHarness {
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}
export type DirectionKind = 'date-input' | 'arabic-date-input' | 'input-otp' | 'scroll-shadow' | 'signed-text' | 'tabs'

/**
 * Mount the requested component with the adapter's own API inside `host`, which already has `dir="rtl"`:
 *
 * date-input: DateInput locale=he-IL defaultValue=2026-09-15
 * arabic-date-input: DateInput locale=ar-EG defaultValue=2026-09-15
 * input-otp: InputOTP length=4
 * scroll-shadow: ScrollShadow orientation=horizontal around any child
 * signed-text: Badge content="99+" and Stat label=Sales value=12 trend="+12%"
 * tabs: Tabs defaultSelectedKey=one, one TabList with Tabs one, two and three
 */
export function directionContract(
  name: string,
  mount: (host: HTMLElement, kind: DirectionKind) => DirectionHarness | Promise<DirectionHarness>,
  // Vue, Svelte and Angular Tabs leave selection and arrow keys to the application.
  options: { tabsKeyboard: boolean },
) {
  describe(`${name} right-to-left`, () => {
    let host: HTMLElement
    let app: DirectionHarness | undefined
    const start = async (kind: DirectionKind) => {
      app = await mount(host, kind)
      await app.flush()
    }
    const press = async (key: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      vi.stubGlobal('ResizeObserver', class {
        observe() {}
        unobserve() {}
        disconnect() {}
      })
      host = document.createElement('div')
      host.dir = 'rtl'
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    })

    it('DateInput keeps a numeric date left to right, so arrows move the way they point', async () => {
      await start('date-input')
      const group = host.querySelector<HTMLElement>('.date-input-segments')!
      expect(group.getAttribute('dir')).toBe('ltr')
      const [day, month] = group.querySelectorAll<HTMLInputElement>('[data-segment]')
      day!.focus()
      await press('ArrowRight')
      expect(document.activeElement).toBe(month)
    })

    it('DateInput follows the page where the locale writes its dates right to left', async () => {
      await start('arabic-date-input')
      const group = host.querySelector<HTMLElement>('.date-input-segments')!
      // Svelte leaves an empty attribute, which also inherits.
      expect(group.dir).toBe('')
      const [day, month] = group.querySelectorAll<HTMLInputElement>('[data-segment]')
      day!.focus()
      await press('ArrowLeft')
      expect(document.activeElement).toBe(month)
    })

    it('InputOTP moves through its left-to-right cells in the direction of the arrow', async () => {
      await start('input-otp')
      const [first, second] = host.querySelectorAll<HTMLInputElement>('.input-otp-cell')
      first!.focus()
      await press('ArrowRight')
      expect(document.activeElement).toBe(second)
      await press('ArrowLeft')
      expect(document.activeElement).toBe(first)
    })

    it('ScrollShadow marks the edges of a negative scroll position', async () => {
      await start('scroll-shadow')
      const node = host.querySelector<HTMLElement>('.scroll-shadow')!
      Object.defineProperties(node, { clientWidth: { value: 100 }, scrollWidth: { value: 300 } })
      const at = async (scrollLeft: number) => {
        Object.defineProperty(node, 'scrollLeft', { configurable: true, value: scrollLeft })
        node.dispatchEvent(new Event('scroll'))
        await app!.flush()
        return node.dataset.scroll
      }
      expect([await at(0), await at(-100), await at(-200)]).toEqual(['end', 'both', 'start'])
    })

    it('Badge and Stat isolate text whose sign would move to the other side of the number', async () => {
      await start('signed-text')
      expect(host.querySelector('.badge > bdi')?.textContent).toBe('99+')
      expect(host.querySelector('.stat-trend > bdi')?.textContent).toBe('+12%')
    })

    if (options.tabsKeyboard) it('Tabs follow the reading direction with horizontal arrows', async () => {
      await start('tabs')
      const active = () => document.activeElement?.textContent?.trim()
      host.querySelector<HTMLElement>('[role="tab"]')!.focus()
      await press('ArrowLeft')
      expect(active()).toBe('Two')
      await press('ArrowRight')
      expect(active()).toBe('One')
    })
  })
}
