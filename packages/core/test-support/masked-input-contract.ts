import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { typeInto } from '../src/__tests__/type-into.js'
import type { InputMaskValue } from '../src/input-mask.js'
import type { MaskedInputOptions } from '../src/masked-input.js'

export interface MaskedInputContractProps extends MaskedInputOptions {
  onValueChange?: (value: string, details: InputMaskValue) => void
}

export interface MaskedInputHarness {
  /** Replace all component props on the mounted instance. */
  update(props: MaskedInputContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Mount MaskedInput inside a native form in `host`. Web Components have no controlled mode. */
export function maskedInputContract(
  name: string,
  mount: (host: HTMLElement, props: MaskedInputContractProps) => MaskedInputHarness | Promise<MaskedInputHarness>,
  { controlled = true } = {},
) {
  describe(`${name} MaskedInput`, () => {
    let host: HTMLElement
    let app: MaskedInputHarness | undefined
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const start = async (props: MaskedInputContractProps) => {
      app = await mount(host, props)
      await settle()
      return app
    }
    const form = () => host.querySelector('form')!
    const field = () => host.querySelector<HTMLInputElement>('.input')!
    const submitted = () => new FormData(form()).getAll('code')
    const edit = async (...args: Parameters<typeof typeInto> extends [unknown, ...infer Rest] ? Rest : never) => {
      field().focus()
      typeInto(field(), ...args)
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

    it('renders a named native text field with its help, keyboard, and first value', async () => {
      const app = await start({
        mask: 'date', name: 'code', label: 'Дата народження', description: 'День, місяць, рік',
        placeholder: 'ДД.ММ.РРРР', autoComplete: 'bday', required: true, defaultValue: '12032024',
      })
      const input = field()
      expect([input.type, input.value, input.placeholder, input.required]).toEqual(['text', '12.03.2024', 'ДД.ММ.РРРР', true])
      expect(['inputmode', 'autocomplete', 'dir'].map(attribute => input.getAttribute(attribute))).toEqual(['numeric', 'bday', 'ltr'])
      expect(input.labels?.[0]?.textContent).toBe('Дата народження')
      const help = () => document.getElementById(input.getAttribute('aria-describedby')!)?.textContent?.trim()
      expect(help()).toBe('День, місяць, рік')
      expect(input.getAttribute('aria-invalid')).toBeNull()
      expect(submitted()).toEqual(['12032024'])
      await app.update({ mask: 'date', name: 'code', label: 'Дата народження', errorMessage: 'Такої дати немає', defaultValue: '12032024' })
      await settle()
      expect([help(), input.getAttribute('aria-invalid')]).toEqual(['Такої дати немає', 'true'])
    })

    it('masks typing and reports the raw and the shown value once the form is up to date', async () => {
      const seen: unknown[] = []
      await start({ mask: 'iban', name: 'code', onValueChange: (value, details) => seen.push([value, details, submitted()]) })
      await edit('213')
      await edit('ч')
      expect(field().value).toBe('UA21 3')
      expect(seen).toHaveLength(3)
      expect(seen[2]).toEqual(['UA213', { value: 'UA213', masked: 'UA21 3', complete: false }, ['UA213']])
    })

    it('blocks a half-filled value with the given message and allows an empty one', async () => {
      await start({ mask: 'edrpou', name: 'code', incompleteMessage: 'Введіть 8 цифр' })
      expect(form().checkValidity()).toBe(true)
      await edit('1234')
      expect([form().checkValidity(), field().validationMessage]).toEqual([false, 'Введіть 8 цифр'])
      await edit('5678')
      expect(form().checkValidity()).toBe(true)
    })

    it('can submit the shown text, and restores the first value on reset', async () => {
      await start({ mask: 'date', name: 'code', submitValue: 'masked', defaultValue: '12032024' })
      field().focus()
      field().select()
      await edit('')
      expect(submitted()).toEqual([''])
      form().reset()
      await settle()
      expect([field().value, submitted()]).toEqual(['12.03.2024', ['12.03.2024']])
    })

    it('submits a read-only value and leaves out a disabled one', async () => {
      const app = await start({ mask: 'rnokpp', name: 'code', defaultValue: '1234567890', readOnly: true })
      expect([field().readOnly, submitted()]).toEqual([true, ['1234567890']])
      await app.update({ mask: 'rnokpp', name: 'code', defaultValue: '1234567890', disabled: true })
      await settle()
      expect([field().disabled, submitted()]).toEqual([true, []])
    })

    it('keeps edits, the caret, and undo when other props change', async () => {
      const app = await start({ mask: 'edrpou', name: 'code' })
      await edit('124')
      field().setSelectionRange(2, 2)
      await edit('3')
      await app.update({ mask: 'edrpou', name: 'code', errorMessage: 'Не знайдено' })
      await settle()
      expect([field().value, field().selectionStart, submitted()]).toEqual(['1234', 3, ['1234']])
      field().dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }))
      await settle()
      expect([field().value, submitted()]).toEqual(['124', ['124']])
    })

    it('stops reporting after it is removed', async () => {
      const onValueChange = vi.fn()
      const mounted = await start({ mask: 'edrpou', onValueChange })
      const input = field()
      app = undefined
      await mounted.destroy()
      typeInto(input, '1')
      expect(onValueChange).not.toHaveBeenCalled()
    })

    if (!controlled) return

    it('shows only what the owner accepts and keeps the caret', async () => {
      let value = '12'
      const props = (): MaskedInputContractProps => ({
        mask: 'date', name: 'code', value,
        onValueChange: next => {
          if (next.includes('9')) return
          value = next
          void app!.update(props())
        },
      })
      await start(props())
      field().focus()
      field().setSelectionRange(1, 1)
      await edit('3')
      expect([field().value, field().selectionStart]).toEqual(['13.2', 2])
      await edit('9')
      expect([field().value, field().selectionStart, submitted()]).toEqual(['13.2', 2, ['132']])
      value = ''
      await app!.update(props())
      await settle()
      expect([field().value, submitted()]).toEqual(['', ['']])
    })
  })
}
