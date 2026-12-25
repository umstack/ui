import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultWorkingHours } from '../src/working-hours.js'
import type { WorkingHoursOptions, WorkingHoursSchedule } from '../src/working-hours.js'

export interface WorkingHoursContractProps extends Omit<WorkingHoursOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: WorkingHoursSchedule) => void
}

export interface WorkingHoursHarness {
  update(props: WorkingHoursContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared adapter contract for WorkingHours mounted inside a native `<form>`. */
export function workingHoursContract(
  adapter: string,
  mount: (host: HTMLElement, props: WorkingHoursContractProps) => WorkingHoursHarness | Promise<WorkingHoursHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} WorkingHours`, () => {
    let host: HTMLElement
    let app: WorkingHoursHarness | undefined
    const start = async (props: WorkingHoursContractProps) => {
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
    const submitted = (): WorkingHoursSchedule | null => {
      const raw = new FormData(form()).get('hours')
      return typeof raw === 'string' && raw ? JSON.parse(raw) as WorkingHoursSchedule : null
    }
    const timeInput = (day: string, shift: number, edge: 'start' | 'end') =>
      host.querySelector<HTMLInputElement>(`input[data-wh-day="${day}"][data-wh-shift="${shift}"][data-wh-time="${edge}"]`)!
    const closedToggle = (day: string) => host.querySelector<HTMLInputElement>(`input[data-wh-closed="${day}"]`)!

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
      const props = { name: 'hours', label: 'Store hours', locale: 'en-US' }
      await start({ ...props, errorMessage: 'Refused by the server' })
      const group = () => host.querySelector('[role="group"][data-invalid="true"]')
      const reasons = (group()?.getAttribute('aria-describedby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent)
      expect(reasons).toContain('Refused by the server')

      await app!.update(props)
      await settle()
      expect(group()).toBeNull()
    })

    it('renders 7 days, adds a break, copies hours to other days, and toggles closed days', async () => {
      const onValueChange = vi.fn()
      await start({ name: 'hours', label: 'Store hours', locale: 'en-US', onValueChange })
      expect(host.querySelectorAll('.working-hours-day')).toHaveLength(7)

      // Add a break on Monday -> splits 09:00-18:00 into 2 shifts with a break badge
      host.querySelector<HTMLButtonElement>('[data-wh-add-break="mon"]')!.click()
      await settle()
      expect(submitted()!.mon.shifts).toHaveLength(2)
      expect(host.querySelector('.working-hours-break')?.textContent).toContain('Break')

      // Copy Monday to weekdays
      host.querySelector<HTMLButtonElement>('[data-wh-copy-open="mon"]')!.click()
      await settle()
      host.querySelector<HTMLButtonElement>('[data-wh-copy-preset="weekdays"]')!.click()
      await settle()
      expect(submitted()!.tue.shifts).toEqual(submitted()!.mon.shifts)
      expect(host.querySelector('.working-hours-status')?.textContent).toContain('Monday')

      // Mark Tuesday closed
      closedToggle('tue').checked = true
      closedToggle('tue').dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect(submitted()!.tue.closed).toBe(true)
    })

    it('supports overnight shifts and blocks submission on same-day and cross-midnight overlaps', async () => {
      const schedule = defaultWorkingHours()
      schedule.mon.shifts = [{ start: '22:00', end: '06:00' }]
      schedule.tue.shifts = [{ start: '08:00', end: '17:00' }]
      await start({ name: 'hours', label: 'Shift schedule', locale: 'en-US', defaultValue: schedule })
      expect(form().checkValidity()).toBe(true)
      expect(host.querySelector('[data-overnight="true"]')).not.toBeNull()

      // Moving Tuesday start to 05:00 creates an overnight overlap with Monday 22:00-06:00
      const tueStart = timeInput('tue', 0, 'start')
      tueStart.value = '05:00'
      tueStart.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(form().checkValidity()).toBe(false)
      expect(host.querySelector('.working-hours-error')?.textContent).toContain('overlaps')

      // Native form reset restores the valid default
      form().reset()
      await settle()
      expect(form().checkValidity()).toBe(true)
      expect(submitted()!.tue.shifts[0]!.start).toBe('08:00')
    })

    it('keeps the time input in place while it is typed in, and links the error to the inputs that cause it', async () => {
      const schedule = defaultWorkingHours()
      schedule.tue.shifts = [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }]
      await start({ name: 'hours', label: 'Store hours', locale: 'en-US', defaultValue: schedule })
      const input = timeInput('tue', 1, 'start')
      input.focus()
      input.value = '11:00'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(timeInput('tue', 1, 'start')).toBe(input)
      expect(document.activeElement).toBe(input)
      expect(submitted()!.tue.shifts[1]).toEqual({ start: '11:00', end: '17:00' })
      expect(input.getAttribute('aria-invalid')).toBe('true')
      const message = document.getElementById(input.getAttribute('aria-describedby')!)!
      expect(message.textContent).toContain('overlap')
      expect(timeInput('mon', 0, 'start').hasAttribute('aria-invalid')).toBe(false)

      input.value = '13:30'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(input.hasAttribute('aria-invalid')).toBe(false)
      expect(input.hasAttribute('aria-describedby')).toBe(false)
      expect(form().checkValidity()).toBe(true)
    })

    it('closes days that a stored schedule leaves out and reports a time that is not valid', async () => {
      await start({
        name: 'hours',
        label: 'Store hours',
        locale: 'en-US',
        defaultValue: { mon: { closed: false, shifts: [{ start: '09:00:00', end: '25:00' }] } } as unknown as WorkingHoursSchedule,
      })
      expect(closedToggle('mon').checked).toBe(false)
      for (const day of ['tue', 'sun']) expect(closedToggle(day).checked).toBe(true)
      expect(submitted()!.mon.shifts[0]!.start).toBe('09:00')
      expect(form().checkValidity()).toBe(false)
      expect(timeInput('mon', 0, 'end').getAttribute('aria-invalid')).toBe('true')
      expect(timeInput('mon', 0, 'start').hasAttribute('aria-invalid')).toBe(false)
    })

    it.runIf(controlled)('respects controlled schedule until owner updates it', async () => {
      const initial = defaultWorkingHours()
      const onValueChange = vi.fn()
      const view = await start({ name: 'hours', locale: 'en-US', value: initial, onValueChange })
      host.querySelector<HTMLButtonElement>('[data-wh-add-break="mon"]')!.click()
      await settle()
      expect(onValueChange).toHaveBeenCalledTimes(1)
      expect(submitted()!.mon.shifts).toHaveLength(1)
      const accepted = onValueChange.mock.calls[0]![0] as WorkingHoursSchedule
      await view.update({ name: 'hours', locale: 'en-US', value: accepted, onValueChange })
      await settle()
      expect(submitted()!.mon.shifts).toHaveLength(2)
    })
  })
}
