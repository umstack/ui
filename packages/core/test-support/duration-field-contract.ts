import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DurationFieldOptions } from '../src/duration-field.js'

export interface DurationFieldContractProps extends Omit<DurationFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  minutesName?: string
  hideStepper?: boolean
  onValueChange?: (value: string, minutes: number | null) => void
  onMinutesChange?: (minutes: number | null) => void
}

export interface DurationFieldHarness {
  update(props: DurationFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared adapter contract for DurationField mounted inside a native `<form>`. */
export function durationFieldContract(
  adapter: string,
  mount: (host: HTMLElement, props: DurationFieldContractProps) => DurationFieldHarness | Promise<DurationFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} DurationField`, () => {
    let host: HTMLElement
    let app: DurationFieldHarness | undefined
    const start = async (props: DurationFieldContractProps) => {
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
    const hours = () => host.querySelector<HTMLInputElement>('[data-duration-part="hours"]')!
    const minutes = () => host.querySelector<HTMLInputElement>('[data-duration-part="minutes"]')!
    const submitted = () => {
      const data = new FormData(form())
      return [data.get('duration'), data.get('durationMinutes')]
    }
    const type = async (el: HTMLInputElement, value: string, ...events: string[]) => {
      el.focus()
      el.value = value
      for (const name of events) el.dispatchEvent(new Event(name, { bubbles: true }))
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

    it('submits both ISO 8601 duration and total minutes, normalizes input, and supports stepping', async () => {
      const onValueChange = vi.fn()
      await start({
        name: 'duration',
        minutesName: 'durationMinutes',
        label: 'Lesson length',
        defaultValue: 'PT1H30M',
        step: 15,
        clearable: true,
        onValueChange,
      })
      expect([hours().value, minutes().value]).toEqual(['1', '30'])
      expect(submitted()).toEqual(['PT1H30M', '90'])

      // Step down by 15 minutes
      host.querySelector<HTMLButtonElement>('[data-duration-step="-1"]')!.click()
      await settle()
      expect(submitted()).toEqual(['PT1H15M', '75'])
      expect(onValueChange).toHaveBeenLastCalledWith('PT1H15M', 75)

      // Typing 90 in minutes carries over on commit
      await type(hours(), '0', 'input')
      await type(minutes(), '90', 'input', 'change')
      expect([hours().value, minutes().value]).toEqual(['1', '30'])
      expect(submitted()).toEqual(['PT1H30M', '90'])

      // Clear empties both hidden inputs
      host.querySelector<HTMLButtonElement>('[data-duration-clear]')!.click()
      await settle()
      expect(submitted()).toEqual(['', ''])
    })

    it('enforces required, min/max validation, disabled, readOnly, and form reset', async () => {
      const view = await start({
        name: 'duration',
        minutesName: 'durationMinutes',
        label: 'Session',
        defaultValue: 'PT45M',
        min: 'PT15M',
        max: 'PT2H',
        required: true,
      })
      expect(form().checkValidity()).toBe(true)
      await type(hours(), '3', 'input', 'change')
      expect(form().checkValidity()).toBe(false)
      expect(host.querySelector<HTMLElement>('.duration-field-error')!.hidden).toBe(false)

      form().reset()
      await settle()
      expect(submitted()).toEqual(['PT45M', '45'])
      expect(form().checkValidity()).toBe(true)

      await view.update({ name: 'duration', minutesName: 'durationMinutes', defaultValue: 'PT45M', disabled: true })
      await settle()
      expect(submitted()).toEqual([null, null])

      await view.update({ name: 'duration', minutesName: 'durationMinutes', defaultValue: 'PT45M', readOnly: true })
      await settle()
      expect(submitted()).toEqual(['PT45M', '45'])
    })

    it('waits with an error the next input can repair, and shows a stored value it cannot read', async () => {
      const view = await start({ name: 'duration', minutesName: 'durationMinutes', label: 'Session', min: 'PT15M', required: true })
      const error = () => host.querySelector<HTMLElement>('.duration-field-error')!
      await type(hours(), '0', 'input', 'change')
      expect(submitted()).toEqual(['PT0M', '0'])
      expect(error().hidden).toBe(true)
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(error().hidden).toBe(false)
      host.querySelector<HTMLInputElement>('.duration-field-proxy')!.focus()
      expect((document.activeElement as HTMLElement).dataset.durationPart).toBe('hours')
      await view.destroy()

      await start({ name: 'duration', minutesName: 'durationMinutes', defaultValue: 'PT1H30M20S' })
      expect(error().hidden).toBe(false)
      expect(error().textContent).toContain('PT1H30M20S')
      expect(hours().getAttribute('aria-describedby')).toContain(error().id)
    })

    it.runIf(controlled)('respects controlled ISO value until owner accepts', async () => {
      const onValueChange = vi.fn()
      const props = { name: 'duration', minutesName: 'durationMinutes', value: 'PT1H', step: 15, onValueChange }
      const view = await start(props)
      host.querySelector<HTMLButtonElement>('[data-duration-step="1"]')!.click()
      await settle()
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('PT1H15M', 75)
      expect(submitted()).toEqual(['PT1H', '60'])
      await view.update({ ...props, value: 'PT1H15M' })
      await settle()
      expect(submitted()).toEqual(['PT1H15M', '75'])
    })

    it.runIf(controlled)('leaves the text alone while a controlled owner accepts every keystroke', async () => {
      const props = { name: 'duration', minutesName: 'durationMinutes', value: 'PT1H' }
      const onValueChange = vi.fn((value: string) => { props.value = value })
      const view = await start({ ...props, onValueChange })
      for (const text of ['7', '75']) {
        await type(minutes(), text, 'input')
        await view.update({ ...props, onValueChange })
        await settle()
        expect([hours().value, minutes().value]).toEqual(['1', text])
      }
      expect(submitted()).toEqual(['PT2H15M', '135'])
      minutes().dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
      expect([hours().value, minutes().value]).toEqual(['2', '15'])
    })
  })
}
