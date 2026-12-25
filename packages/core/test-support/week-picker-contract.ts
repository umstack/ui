import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WeekPickerOptions } from '../src/week-picker.js'

export interface WeekPickerContractProps extends Omit<WeekPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (date: string) => void
}

export interface WeekPickerHarness {
  update(props: WeekPickerContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared adapter contract for WeekPicker mounted inside a native `<form>`. */
export function weekPickerContract(
  adapter: string,
  mount: (host: HTMLElement, props: WeekPickerContractProps) => WeekPickerHarness | Promise<WeekPickerHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} WeekPicker`, () => {
    let host: HTMLElement
    let app: WeekPickerHarness | undefined
    const start = async (props: WeekPickerContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const submitted = () => new FormData(form()).get('sprintWeek')
    const dayBtn = (iso: string) => host.querySelector<HTMLButtonElement>(`button[data-week-date="${iso}"]`)!
    const weekBtn = (week: string) => host.querySelector<HTMLButtonElement>(`button[data-week-row="${week}"]`)!
    const key = async (k: string) => {
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('renders ISO weeks with locale first weekday and selects across year change (W53 -> W01)', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'sprintWeek', label: 'Sprint week', locale: 'en-US', defaultValue: '2026-W53', clearable: true, onValueChange })
      const headers = [...host.querySelectorAll('thead th')].map(th => th.getAttribute('abbr') || th.textContent?.trim())
      expect(headers[1]).toBe('Sunday')
      expect(submitted()).toBe('2026-W53')
      expect(weekBtn('2026-W53').dataset.selected).toBe('true')

      // Navigate into 2027-W01
      dayBtn('2026-12-31').focus()
      await key('ArrowDown')
      expect((document.activeElement as HTMLElement).dataset.weekDate).toBe('2027-01-07')
      ;(document.activeElement as HTMLButtonElement).click()
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2027-W01')
      expect(submitted()).toBe('2027-W01')

      host.querySelector<HTMLButtonElement>('[data-week-clear]')!.click()
      await settle()
      expect(submitted()).toBe('')
    })

    it('uses Monday-first in uk-UA, blocks unavailable/out-of-range weeks, and enforces required + reset', async () => {
      const onValueChange = vi.fn()
      await start({
        name: 'sprintWeek',
        label: 'Тиждень',
        locale: 'uk-UA',
        defaultFocusedValue: '2026-03-29',
        min: '2026-W12',
        max: '2026-W14',
        unavailableWeeks: ['2026-W13'],
        required: true,
        onValueChange,
      })
      const headers = [...host.querySelectorAll('thead th')].map(th => th.getAttribute('abbr') || th.textContent?.trim())
      expect(headers[1]).toBe('понеділок')
      expect(form().checkValidity()).toBe(false)
      // 2026-03-29 is Sunday of 2026-W13 (Kyiv spring DST day) — blocked because unavailable
      dayBtn('2026-03-29').click()
      await settle()
      expect(onValueChange).not.toHaveBeenCalled()
      // 2026-03-30 is Monday of 2026-W14
      dayBtn('2026-03-30').click()
      await settle()
      expect(submitted()).toBe('2026-W14')
      expect(form().checkValidity()).toBe(true)

      form().reset()
      await settle()
      expect(submitted()).toBe('')
    })

    it.runIf(controlled)('respects controlled ISO week until owner accepts', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'sprintWeek', locale: 'uk-UA', value: '2026-W13', onValueChange }
      const view = await start(props)
      weekBtn('2026-W14').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-W14')
      expect(submitted()).toBe('2026-W13')
      await view.update({ ...props, value: '2026-W14' })
      await settle()
      expect(submitted()).toBe('2026-W14')
    })
  })
}
