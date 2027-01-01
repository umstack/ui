import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderOnServer } from './server-render.js'

export interface DatePickerContractProps {
  name?: string
  label?: string
  value?: string
  defaultValue?: string
  description?: string
  errorMessage?: string
  disabled?: boolean
  required?: boolean
  clearable?: boolean
  onValueChange?: (value: string) => void
}

export interface DatePickerHarness {
  update: (props: DatePickerContractProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

interface DatePickerServer {
  render: (props: DatePickerContractProps) => string | Promise<string>
  hydrate: (host: HTMLElement, props: DatePickerContractProps) => Promise<{ destroy: () => void | Promise<void> }>
}

/**
 * Validity and reset of the DatePicker with a read-only field: all adapters but Web and Remix, which have typed segments.
 * `form-browser-contract.ts` proves the pressed submit, the focus and the pressed reset in a real browser.
 */
export function datePickerContract(
  adapter: string,
  mount: (host: HTMLElement, props: DatePickerContractProps) => DatePickerHarness | Promise<DatePickerHarness>,
  server?: DatePickerServer,
) {
  describe(`${adapter} DatePicker in a form`, () => {
    let app: { destroy: () => void | Promise<void> } | undefined
    let host: HTMLElement
    const props = { name: 'due', label: 'Due date', required: true }
    const start = async (initial: DatePickerContractProps) => {
      host = document.createElement('div')
      document.body.append(host)
      const harness = await mount(host, initial)
      app = harness
      await harness.flush()
      return harness
    }
    const form = () => host.querySelector('form')!
    const field = () => host.querySelector<HTMLInputElement>('.date-picker-input')!
    const submitted = () => [...new FormData(form())]
    const message = () => (field().getAttribute('aria-describedby') ?? '').split(' ')
      .flatMap(id => [...(document.getElementById(id)?.children ?? [])])
      .filter(part => !part.hasAttribute('hidden'))
      .map(part => part.textContent?.trim())
    const pick = async (day: string, { flush }: DatePickerHarness) => {
      field().click()
      await flush()
      host.querySelector<HTMLButtonElement>(`[aria-label="${day}"]`)!.click()
      await flush()
    }
    const reset = async ({ flush }: DatePickerHarness) => {
      form().reset()
      await new Promise(resolve => { setTimeout(resolve) })
      await flush()
    }

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.restoreAllMocks()
    })

    it('is invalid while it is required and empty, and says so in the description of the field', async () => {
      const view = await start({ ...props, description: 'A working day' })
      const live = host.querySelector('.date-picker-error[aria-live="polite"]')
      expect(live).not.toBeNull()
      expect(message()).toEqual(['A working day'])
      expect(field().getAttribute('aria-invalid')).toBeNull()

      expect(form().checkValidity()).toBe(false)
      await view.flush()
      expect(message()).toEqual(['Please select a date.'])
      // A live region speaks only when it was on the page before its text.
      expect(host.querySelector('.date-picker-error')).toBe(live)
      expect(field().getAttribute('aria-invalid')).toBe('true')
      expect(host.querySelector('.date-picker-wrapper')!.getAttribute('data-invalid')).toBe('true')
      expect(submitted()).toEqual([['due', '']])
    })

    it('hides the message after a date is chosen and sends one value', async () => {
      const onValueChange = vi.fn()
      const view = await start({ ...props, description: 'A working day', onValueChange })
      form().checkValidity()
      await view.flush()
      const today = new Date()
      const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-15`
      await pick(day, view)
      expect(form().checkValidity()).toBe(true)
      expect(message()).toEqual(['A working day'])
      expect(field().getAttribute('aria-invalid')).toBeNull()
      expect(onValueChange.mock.calls).toEqual([[day]])
      expect(submitted()).toEqual([['due', day]])
    })

    it('shows the error text of the application instead, which does not block the form', async () => {
      const view = await start({ ...props, errorMessage: 'The office is closed' })
      expect(message()).toEqual(['The office is closed'])
      expect(form().checkValidity()).toBe(false)
      await view.flush()
      expect(message()).toEqual(['The office is closed'])

      await view.update({ ...props, value: '2026-09-15', errorMessage: 'The office is closed' })
      await view.flush()
      expect(form().checkValidity()).toBe(true)
      expect(message()).toEqual(['The office is closed'])
    })

    it('does not check a field that is disabled or not required', async () => {
      const view = await start({ ...props, disabled: true })
      expect(form().checkValidity()).toBe(true)
      await view.update({ ...props, required: false })
      await view.flush()
      expect(form().checkValidity()).toBe(true)
      await view.update(props)
      await view.flush()
      expect(form().checkValidity()).toBe(false)
    })

    it('returns to the start value on reset and hides the message', async () => {
      const view = await start({ ...props, defaultValue: '2026-09-15', clearable: true })
      host.querySelector<HTMLButtonElement>('.date-picker-clear-btn')!.click()
      await view.flush()
      expect(form().checkValidity()).toBe(false)
      await view.flush()
      expect(message()).toEqual(['Please select a date.'])

      await reset(view)
      expect([field().value, submitted(), message(), form().checkValidity()]).toEqual(['2026-09-15', [['due', '2026-09-15']], [], true])

      await pick('2026-09-20', view)
      expect(submitted()).toEqual([['due', '2026-09-20']])
      form().addEventListener('reset', event => event.preventDefault(), { once: true })
      await reset(view)
      expect(submitted()).toEqual([['due', '2026-09-20']])
    })

    if (server) {
      it('takes over the server HTML and keeps its validity', async () => {
        const problems = [vi.spyOn(console, 'error').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})]
        host = document.createElement('div')
        host.innerHTML = await renderOnServer(() => server.render(props))
        document.body.append(host)
        // Before any script runs, the browser already stops the form.
        expect(form().checkValidity()).toBe(false)
        const before = field()
        app = await server.hydrate(host, props)
        expect(problems.flatMap(problem => problem.mock.calls)).toEqual([])
        expect(field()).toBe(before)
        expect(form().checkValidity()).toBe(false)
        await vi.waitFor(() => expect(message()).toEqual(['Please select a date.']))
      })
    }
  })
}
