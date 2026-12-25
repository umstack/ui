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
