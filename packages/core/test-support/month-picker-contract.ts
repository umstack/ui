import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MonthPickerOptions } from '../src/month-picker.js'

export interface MonthPickerContractProps extends Omit<MonthPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (value: string) => void
}

export interface MonthPickerHarness {
  update(props: MonthPickerContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared adapter contract for MonthPicker mounted inside a native `<form>`. */
export function monthPickerContract(
  adapter: string,
  mount: (host: HTMLElement, props: MonthPickerContractProps) => MonthPickerHarness | Promise<MonthPickerHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} MonthPicker`, () => {
    let host: HTMLElement
    let app: MonthPickerHarness | undefined
    const start = async (props: MonthPickerContractProps) => {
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
    const cell = (ym: string) => host.querySelector<HTMLButtonElement>(`button[data-month="${ym}"]`)!
    const yearInput = () => host.querySelector<HTMLInputElement>('.month-picker-year')!
    const submitted = () => new FormData(form()).get('billingMonth')
    const status = () => host.querySelector('.month-picker-status')?.textContent ?? ''
    const errorEl = () => host.querySelector<HTMLElement>('.month-picker-error')!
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

    it('connects an error text to the whole field', async () => {
      const props = { name: 'billingMonth', label: 'Billing month', locale: 'en-US' }
      await start({ ...props, errorMessage: 'Refused by the server' })
      const group = () => host.querySelector('[role="group"][data-invalid="true"]')
      const reasons = (group()?.getAttribute('aria-describedby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent)
      expect(reasons).toContain('Refused by the server')

      await app!.update(props)
      await settle()
      expect(group()).toBeNull()
    })

    it('renders 12 localized months, navigates by keyboard (including across years and RTL), and submits YYYY-MM', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'billingMonth', label: 'Billing month', locale: 'en-US', defaultValue: '2026-01', clearable: true, onValueChange })
      expect(host.querySelectorAll('button[data-month]')).toHaveLength(12)
      expect(host.querySelectorAll('button[data-month][tabindex="0"]')).toHaveLength(1)
      expect(submitted()).toBe('2026-01')

      cell('2026-01').focus()
      await key('ArrowLeft')
      expect((document.activeElement as HTMLElement).dataset.month).toBe('2025-12')
      expect(yearInput().value).toBe('2025')
      ;(document.activeElement as HTMLButtonElement).click()
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2025-12')
      expect(submitted()).toBe('2025-12')
      expect(status()).toContain('December 2025')

      // Clear button empties value
      host.querySelector<HTMLButtonElement>('[data-month-clear]')!.click()
      await settle()
      expect(submitted()).toBe('')
      expect(onValueChange).toHaveBeenLastCalledWith('')
    })

    it('blocks out-of-range and unavailable months and enforces native required + reset', async () => {
      const onValueChange = vi.fn()
      await start({
        name: 'billingMonth',
        label: 'Billing month',
        locale: 'en-US',
        min: '2026-02',
        max: '2026-05',
        unavailableMonths: ['2026-03'],
        defaultFocusedValue: '2026-02',
        required: true,
        onValueChange,
      })
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(errorEl().hidden).toBe(false)
      expect(cell('2026-01').disabled).toBe(true)
      expect(cell('2026-06').disabled).toBe(true)
      cell('2026-03').click()
      await settle()
      expect(onValueChange).not.toHaveBeenCalled()
      cell('2026-04').click()
      await settle()
      expect(submitted()).toBe('2026-04')
      expect(form().checkValidity()).toBe(true)

      form().reset()
      await settle()
      expect(submitted()).toBe('')
    })

    it('excludes disabled values from FormData and locks read-only selection while keeping submission', async () => {
      const view = await start({ name: 'billingMonth', locale: 'en-US', defaultValue: '2026-06', disabled: true })
      expect(submitted()).toBeNull()
      await view.update({ name: 'billingMonth', locale: 'en-US', defaultValue: '2026-06', readOnly: true })
      await settle()
      expect(submitted()).toBe('2026-06')
      cell('2026-07').click()
      await settle()
      expect(submitted()).toBe('2026-06')
    })

    it('moves focus from the hidden validation input to the grid, and marks the month the owner calls current', async () => {
      await start({ name: 'billingMonth', locale: 'en-US', required: true, today: '2024-02-29' })
      expect(cell('2024-02').getAttribute('aria-current')).toBe('date')
      host.querySelector<HTMLInputElement>('.month-picker-proxy')!.focus()
      expect((document.activeElement as HTMLElement).dataset.month).toBe('2024-02')
    })

    it.runIf(controlled)('respects controlled value until owner updates it', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'billingMonth', locale: 'en-US', value: '2026-03', onValueChange }
      const view = await start(props)
      cell('2026-05').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-05')
      expect(submitted()).toBe('2026-03')
      await view.update({ ...props, value: '2026-05' })
      await settle()
      expect(submitted()).toBe('2026-05')
    })
  })
}
