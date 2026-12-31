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
    let answer: (() => void | Promise<void>) | undefined
    const settle = async () => {
      await app!.flush()
      const accept = answer
      answer = undefined
      await accept?.()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const part = (key: keyof UkrainianNameValue) =>
      host.querySelector<HTMLInputElement>(`.uk-name-input[data-name-part="${key}"]`)!

    const paste = async (key: keyof UkrainianNameValue, text: string) => {
      const event = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
      part(key).focus()
      part(key).dispatchEvent(event)
      await settle()
      return event.defaultPrevented
    }
    const shown = () => (['surname', 'firstName', 'patronymic'] as const).map(key => part(key).value)

    /** An owner that accepts every requested value, like a plain state variable. It answers in `settle`. */
    const startOwned = async (props: UkrainianNameFieldContractProps) => {
      let current: UkrainianNameFieldContractProps = {
        ...props,
        onValueChange: (value: UkrainianNameValue) => {
          props.onValueChange?.(value)
          current = { ...current, value }
          answer = () => app!.update(current)
        },
      }
      await start(current)
      await settle()
      return {
        update: async (next: Partial<UkrainianNameFieldContractProps>) => {
          current = { ...current, ...next }
          await app!.update(current)
          await settle()
        },
      }
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = answer = undefined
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

    it('never blocks a person without a patronymic, and says which part is missing', async () => {
      await start({ name: 'student', label: 'Full name', required: true })
      const type = async (key: keyof UkrainianNameValue, text: string) => {
        part(key).value = text
        part(key).dispatchEvent(new Event('input', { bubbles: true }))
        await settle()
      }
      await type('surname', 'Коваль')
      await type('firstName', '  ')
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect([part('surname').getAttribute('aria-invalid'), part('firstName').getAttribute('aria-invalid')]).toEqual([null, 'true'])
      expect(document.getElementById(part('firstName').getAttribute('aria-describedby')!)?.textContent).toBe('Enter surname and first name.')
      await type('firstName', 'Олена')
      expect(form().checkValidity()).toBe(true)
      expect(part('patronymic').required).toBe(false)
    })

    it('splits by what the words are, shows it, and undoes it', async () => {
      await start({ name: 'student', label: 'Full name' })
      const undo = () => host.querySelector<HTMLButtonElement>('.uk-name-undo')
      expect(undo()?.hidden ?? true).toBe(true)

      expect(await paste('surname', 'Тарас Григорович Шевченко')).toBe(true)
      expect(shown()).toEqual(['Шевченко', 'Тарас', 'Григорович'])
      expect(host.querySelector('.uk-name-status')?.textContent).toContain('split')
      undo()!.focus()
      undo()!.click()
      await settle()
      expect(shown()).toEqual(['Тарас Григорович Шевченко', '', ''])
      expect(document.activeElement).toBe(part('surname'))
      expect(undo()?.hidden ?? true).toBe(true)
    })

    it('leaves typed parts and doubtful text alone', async () => {
      await start({ name: 'student', label: 'Full name', defaultValue: { surname: 'Коваль' } })
      expect(await paste('firstName', 'Шевченко Тарас Григорович')).toBe(false)
      expect(shown()).toEqual(['Коваль', '', ''])
      expect(await paste('firstName', 'Олена Петрівна')).toBe(true)
      expect(shown()).toEqual(['Коваль', 'Олена', 'Петрівна'])
    })

    it.runIf(controlled)('keeps the caret while a controlled owner accepts every key', async () => {
      await startOwned({ name: 'student', label: 'Full name', value: { surname: 'Ковль' } })
      const field = part('surname')
      field.focus()
      field.value = 'Коваль'
      field.setSelectionRange(4, 4)
      field.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      expect([field.value, field.selectionStart, part('surname') === field]).toEqual(['Коваль', 4, true])
    })
  })
}
