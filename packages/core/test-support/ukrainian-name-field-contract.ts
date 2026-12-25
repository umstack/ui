import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UkrainianNameFieldOptions, UkrainianNameValue } from '../src/ukrainian-name-field.js'

export interface UkrainianNameFieldContractProps
  extends Omit<UkrainianNameFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: UkrainianNameValue) => void
}

export interface UkrainianNameFieldHarness {
  update(props: UkrainianNameFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export function ukrainianNameFieldContract(
  name: string,
  mount: (host: HTMLElement, props: UkrainianNameFieldContractProps) => UkrainianNameFieldHarness | Promise<UkrainianNameFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} UkrainianNameField`, () => {
    let host: HTMLElement
    let app: UkrainianNameFieldHarness | undefined

    const start = async (props: UkrainianNameFieldContractProps) => {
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
    const part = (key: keyof UkrainianNameValue) =>
      host.querySelector<HTMLInputElement>(`.uk-name-input[data-name-part="${key}"]`)!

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

    it('splits pasted full names, keeps patronymic optional, uses right autocomplete, and submits FormData', async () => {
      await start({ name: 'student', label: 'Full name', required: true })
      expect([part('surname').getAttribute('autocomplete'), part('firstName').getAttribute('autocomplete'), part('patronymic').getAttribute('autocomplete')])
        .toEqual(['family-name', 'given-name', 'additional-name'])
      expect(part('patronymic').required).toBe(false)

      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: { getData: () => 'Шевченко Тарас Григорович' },
      })
      part('surname').dispatchEvent(pasteEvent)
      await settle()

      const data = new FormData(form())
      expect([data.get('student[surname]'), data.get('student[firstName]'), data.get('student[patronymic]')])
        .toEqual(['Шевченко', 'Тарас', 'Григорович'])
      expect(form().checkValidity()).toBe(true)

      form().reset()
      await settle()
      expect(part('surname').value).toBe('')
    })

    it.runIf(controlled)('respects controlled value', async () => {
      const onValueChange = vi.fn()
      const props: UkrainianNameFieldContractProps = {
        name: 'student',
        value: { surname: 'Коваль', firstName: 'Олена', patronymic: '' },
        onValueChange,
      }
      const view = await start(props)
      part('firstName').value = 'Марія'
      part('firstName').dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect(onValueChange).toHaveBeenCalledWith({ surname: 'Коваль', firstName: 'Марія', patronymic: '' })
      expect(part('firstName').value).toBe('Олена')

      await view.update({ ...props, value: { surname: 'Коваль', firstName: 'Марія', patronymic: '' } })
      await settle()
      expect(part('firstName').value).toBe('Марія')
    })
  })
}
