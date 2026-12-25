import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RepeatRuleOptions } from '../src/repeat-rule.js'

export interface RepeatRuleContractProps extends Omit<RepeatRuleOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  onValueChange?: (value: string) => void
}

export interface RepeatRuleHarness {
  update(props: RepeatRuleContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared adapter contract for RepeatRule mounted inside a native `<form>`. */
export function repeatRuleContract(
  adapter: string,
  mount: (host: HTMLElement, props: RepeatRuleContractProps) => RepeatRuleHarness | Promise<RepeatRuleHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} RepeatRule`, () => {
    let host: HTMLElement
    let app: RepeatRuleHarness | undefined
    const start = async (props: RepeatRuleContractProps) => {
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
    const submitted = () => new FormData(form()).get('rrule')
    const previewDates = () => [...host.querySelectorAll<HTMLTimeElement>('.repeat-rule-preview time')].map(el => el.dateTime)
    const summary = () => host.querySelector('.repeat-rule-summary')?.textContent?.trim() ?? ''
    const field = <T extends HTMLInputElement | HTMLSelectElement>(name: string) =>
      host.querySelector<T>(`[data-rr-field="${name}"]`)!
    const choose = async (name: string, value: string) => {
      field(name).value = value
      field(name).dispatchEvent(new Event('change', { bubbles: true }))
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
      const props = { name: 'rrule', label: 'Repeats', locale: 'en-US' }
      await start({ ...props, errorMessage: 'Refused by the server' })
      const group = () => host.querySelector('[role="group"][data-invalid="true"]')
      const reasons = (group()?.getAttribute('aria-describedby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent)
      expect(reasons).toContain('Refused by the server')

      await app!.update(props)
      await settle()
      expect(group()).toBeNull()
    })

    it('emits RFC 5545 RRULE, shows localized sentence and 5 preview dates, and resets in a form', async () => {
      const onValueChange = vi.fn()
      await start({
        name: 'rrule',
        label: 'Recurrence',
        locale: 'en-US',
        startDate: '2026-01-05',
        defaultValue: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260401',
        onValueChange,
      })
      expect(submitted()).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260401')
      expect(summary()).toContain('Every 2 weeks on Monday, until')
      expect(previewDates()).toEqual(['2026-01-05', '2026-01-19', '2026-02-02', '2026-02-16', '2026-03-02'])

      // Switch to never-ending rule and toggle Friday as well
      const endMode = field<HTMLSelectElement>('endMode')
      endMode.value = 'never'
      endMode.dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect(submitted()).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO')
      expect(previewDates()).toHaveLength(5)

      host.querySelector<HTMLButtonElement>('[data-rr-weekday="FR"]')!.click()
      await settle()
      expect(submitted()).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR')
      expect(onValueChange).toHaveBeenLastCalledWith('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR')

      form().reset()
      await settle()
      expect(submitted()).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260401')
    })

    it('renders Ukrainian summary and validates out-of-range until dates', async () => {
      await start({
        name: 'rrule',
        label: 'Повторення',
        locale: 'uk-UA',
        startDate: '2026-01-05',
        max: '2026-06-01',
        defaultValue: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260401',
      })
      expect(summary()).toContain('Кожні 2 тижні')
      expect(form().checkValidity()).toBe(true)

      const until = field<HTMLInputElement>('until')
      until.value = '2026-08-01'
      until.dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect(form().checkValidity()).toBe(false)
      expect(host.querySelector<HTMLElement>('.repeat-rule-error')!.hidden).toBe(false)
    })

    it('keeps a rule it cannot edit, says so, and replaces it only when a frequency is chosen', async () => {
      const onValueChange = vi.fn()
      const rule = 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1'
      await start({ name: 'rrule', label: 'Recurrence', locale: 'en-US', startDate: '2026-01-05', defaultValue: rule, onValueChange })
      expect(submitted()).toBe(rule)
      expect(summary()).toContain(rule)
      expect(field<HTMLSelectElement>('freq').value).toBe('CUSTOM')
      const shown = [...host.querySelectorAll<HTMLElement>('[data-rr-field]')].filter(el => !el.closest('[hidden]'))
      expect(shown.map(el => el.dataset.rrField)).toEqual(['freq'])
      expect(form().checkValidity()).toBe(true)
      expect(onValueChange).not.toHaveBeenCalled()

      await choose('freq', 'DAILY')
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('FREQ=DAILY')
      expect(submitted()).toBe('FREQ=DAILY')
    })

    it('has no rule until a frequency is chosen', async () => {
      await start({ name: 'rrule', label: 'Recurrence', locale: 'en-US', startDate: '2026-01-05', required: true })
      expect(submitted()).toBe('')
      expect(field<HTMLSelectElement>('freq').value).toBe('')
      expect(form().checkValidity()).toBe(false)
      await choose('freq', 'WEEKLY')
      expect(submitted()).toBe('FREQ=WEEKLY;BYDAY=MO')
      expect(form().checkValidity()).toBe(true)
      await choose('freq', '')
      expect(submitted()).toBe('')
    })

    it('does not turn a cleared end date into an endless rule, and links the error to the date', async () => {
      const onValueChange = vi.fn()
      await start({
        name: 'rrule', label: 'Recurrence', locale: 'en-US', startDate: '2026-01-05',
        defaultValue: 'FREQ=DAILY;UNTIL=20260401', onValueChange,
      })
      const until = field<HTMLInputElement>('until')
      until.focus()
      until.value = ''
      for (const name of ['input', 'change']) until.dispatchEvent(new Event(name, { bubbles: true }))
      await settle()
      expect(field('until')).toBe(until)
      expect(until.value).toBe('')
      expect(onValueChange).not.toHaveBeenCalled()
      // The hidden validation input of the field leads back to the date.
      expect(form().checkValidity()).toBe(false)
      await settle()
      const error = host.querySelector<HTMLElement>('.repeat-rule-error')!
      expect(error.hidden).toBe(false)
      expect(until.getAttribute('aria-invalid')).toBe('true')
      expect(until.getAttribute('aria-describedby')).toContain(error.id)
      expect(field('interval').hasAttribute('aria-invalid')).toBe(false)
    })

    it('keeps focus on a weekday that is switched', async () => {
      await start({ name: 'rrule', label: 'Recurrence', locale: 'en-US', startDate: '2026-01-05', defaultValue: 'FREQ=WEEKLY;BYDAY=MO' })
      const friday = host.querySelector<HTMLButtonElement>('[data-rr-weekday="FR"]')!
      friday.focus()
      friday.click()
      await settle()
      expect(document.activeElement).toBe(friday)
      expect(friday.getAttribute('aria-pressed')).toBe('true')
    })

    it.runIf(controlled)('respects controlled RRULE until owner accepts', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'rrule', locale: 'en-US', startDate: '2026-01-05', value: 'FREQ=DAILY', onValueChange }
      const view = await start(props)
      const interval = field<HTMLInputElement>('interval')
      interval.value = '3'
      interval.dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('FREQ=DAILY;INTERVAL=3')
      expect(submitted()).toBe('FREQ=DAILY')
      await view.update({ ...props, value: 'FREQ=DAILY;INTERVAL=3' })
      await settle()
      expect(submitted()).toBe('FREQ=DAILY;INTERVAL=3')
    })
  })
}
