import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MoneyFieldOptions } from '../src/money-field.js'

export interface MoneyFieldContractProps extends Omit<MoneyFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  name?: string
  currencyName?: string
  placeholder?: string
  hideStepper?: boolean
  onValueChange?: (value: string) => void
  onCurrencyChange?: (currency: string) => void
}

export interface MoneyFieldHarness {
  /** Replace all component props on the mounted instance. */
  update(props: MoneyFieldContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Mount MoneyField inside a native form in `host`. Web Components have no controlled mode. */
export function moneyFieldContract(
  name: string,
  mount: (host: HTMLElement, props: MoneyFieldContractProps) => MoneyFieldHarness | Promise<MoneyFieldHarness>,
  { controlled = true } = {},
) {
  describe(`${name} MoneyField`, () => {
    let host: HTMLElement
    let app: MoneyFieldHarness | undefined
    const start = async (props: MoneyFieldContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    // Form resets and focus checks run after the event that caused them.
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const part = <T extends HTMLElement = HTMLElement>(value: string) => host.querySelector<T>(`.money-field-${value}`)!
    const input = () => part<HTMLInputElement>('input')
    const select = () => part<HTMLSelectElement>('select')
    const shown = () => input().value.replace(/[\u00a0\u202f]/g, ' ')
    const steppers = () => [...host.querySelectorAll<HTMLButtonElement>('.number-input-stepper')]
    const submitted = () => {
      const data = new FormData(form())
      return [data.get('price'), data.get('currency')]
    }
    const description = () => (input().getAttribute('aria-describedby') ?? '')
      .split(' ').map(id => document.getElementById(id)?.textContent?.trim()).join(' | ')
    const fire = async (control: HTMLInputElement | HTMLSelectElement, value: string, ...events: string[]) => {
      control.focus()
      control.value = value
      for (const event of events) control.dispatchEvent(new Event(event, { bubbles: true }))
      await settle()
    }
    const fixed = { name: 'price', currencyName: 'currency', locale: 'uk-UA', currency: 'UAH' }
    const choice = { name: 'price', currencyName: 'currency', locale: 'uk-UA', currencies: ['UAH', 'EUR', 'JPY'] }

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

    it('formats the amount for the language, names every control, and submits an exact decimal', async () => {
      await start({ ...fixed, label: 'Price', description: 'With VAT', placeholder: '0,00', defaultValue: '12345678901234567.5' })
      expect([input().type, input().inputMode, shown(), input().placeholder]).toEqual(['text', 'decimal', '12 345 678 901 234 567,50', '0,00'])
      expect(input().labels?.[0]?.textContent?.trim()).toBe('Price')
      expect(description()).toMatch(/.+ \| With VAT$/)
      expect([part('symbol').textContent?.trim(), part('symbol').getAttribute('aria-hidden')]).toEqual(['₴', 'true'])
      expect(input().compareDocumentPosition(part('symbol')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(steppers().map(button => [button.type, button.getAttribute('aria-label')]))
        .toEqual([['button', 'Price: Increase amount'], ['button', 'Price: Decrease amount']])
      expect(select()).toBeNull()
      expect(submitted()).toEqual(['12345678901234567.50', 'UAH'])
    })

    it('puts the symbol first where the language does, and names a field without a label', async () => {
      await start({ locale: 'en-US', currency: 'USD', hideStepper: true })
      expect(part('symbol').textContent?.trim()).toBe('$')
      expect(part('symbol').compareDocumentPosition(input()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect([input().getAttribute('aria-label'), steppers().length]).toEqual(['Amount', 0])
    })

    it('leaves typed text alone, submits it at once, and formats it when the edit ends', async () => {
      const values: unknown[] = []
      await start({ ...fixed, onValueChange: value => values.push([value, submitted()[0]]) })
      await fire(input(), '1234.5', 'input')
      expect([shown(), submitted()[0]]).toEqual(['1234.5', '1234.50'])
      await fire(input(), '1234.5', 'change')
      expect(shown()).toBe('1 234,50')
      await fire(input(), '', 'input', 'change')
      // Native form values are ready before the callback runs.
      expect(values).toEqual([['1234.50', '1234.50'], ['', '']])
    })

    it('keeps an unreadable amount, explains it, and blocks submission until it is corrected', async () => {
      const onValueChange = vi.fn()
      await start({ ...fixed, label: 'Price', defaultValue: '12.34', onValueChange })
      await fire(input(), '12,345', 'input')
      expect(input().getAttribute('aria-invalid')).not.toBe('true')
      await fire(input(), '12,345', 'change')
      expect([shown(), submitted()[0], input().getAttribute('aria-invalid')]).toEqual(['12,345', '', 'true'])
      expect(description()).toContain('Enter no more than 2 decimal places for UAH.')
      expect([part('error').hidden, form().checkValidity()]).toEqual([false, false])
      await fire(input(), '12,34', 'input')
      expect([part('error').hidden, form().checkValidity(), submitted()[0]]).toEqual([true, true, '12.34'])
      expect(onValueChange.mock.calls).toEqual([[''], ['12.34']])
    })

    it('changes the currency with a native select and keeps the amount', async () => {
      const [onValueChange, onCurrencyChange] = [vi.fn(), vi.fn()]
      await start({ ...choice, label: 'Price', defaultCurrency: 'EUR', defaultValue: '1500', onValueChange, onCurrencyChange })
      expect([select().value, select().getAttribute('aria-label')]).toEqual(['EUR', 'Price: Currency'])
      expect([...select().options].map(option => option.textContent?.trim())).toEqual(['UAH ₴', 'EUR €', 'JPY ¥'])
      expect(part('symbol')).toBeNull()
      await fire(select(), 'JPY', 'input', 'change')
      expect([shown(), select().value, submitted()]).toEqual(['1 500', 'JPY', ['1500', 'JPY']])
      expect(part('status').textContent).not.toBe('')
      expect([onCurrencyChange.mock.calls, onValueChange.mock.calls]).toEqual([[['JPY']], [['1500']]])
    })

    it('understands a pasted amount and the currency in it', async () => {
      const onCurrencyChange = vi.fn()
      await start({ ...choice, onCurrencyChange })
      await fire(input(), '€1,234.50', 'input', 'change')
      expect([shown(), select().value, submitted()]).toEqual(['1 234,50', 'EUR', ['1234.50', 'EUR']])
      expect(onCurrencyChange).toHaveBeenCalledExactlyOnceWith('EUR')
      await fire(input(), '£5', 'input', 'change')
      expect([shown(), submitted()[0], part('error').textContent]).toEqual(['£5', '', 'Enter an amount in UAH, EUR, JPY.'])
    })

    it('steps with the buttons and arrow keys, announces the result, and stops at the limits', async () => {
      const onValueChange = vi.fn()
      await start({ ...fixed, defaultValue: '0.10', step: '0.2', max: '0.5', onValueChange })
      steppers()[0]!.focus()
      steppers()[0]!.click()
      await settle()
      expect([shown(), submitted()[0], document.activeElement]).toEqual(['0,30', '0.30', steppers()[0]])
      expect(part('status').textContent).toContain('0,30')
      const press = async (key: string, init: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
        input().dispatchEvent(event)
        await settle()
        return event.defaultPrevented
      }
      expect([await press('ArrowUp'), await press('ArrowUp'), await press('ArrowDown', { altKey: true })]).toEqual([true, true, false])
      expect(submitted()[0]).toBe('0.50')
      steppers()[1]!.click()
      await settle()
      expect(onValueChange.mock.calls).toEqual([['0.30'], ['0.50'], ['0.30']])
    })

    it('reports limits and negative amounts without changing them', async () => {
      const view = await start({ ...fixed, max: '1000' })
      await fire(input(), '-5', 'input', 'change')
      expect([shown(), part('error').textContent, form().checkValidity()]).toEqual(['-5,00', 'Enter an amount of zero or more.', false])
      await view.update({ ...fixed, max: '1000', allowNegative: true })
      await settle()
      expect([shown(), form().checkValidity()]).toEqual(['-5,00', true])
      await fire(input(), '1000,01', 'input', 'change')
      expect(part('error').textContent?.replace(/\s/g, ' ')).toBe('Enter 1 000,00 ₴ or less.')
    })

    it('requires an amount and shows the message after a rejected submission', async () => {
      await start({ ...fixed, label: 'Price', required: true })
      expect([input().required, part('error').hidden]).toEqual([true, true])
      expect(form().checkValidity()).toBe(false)
      await settle()
      expect(part('error').textContent).toBe('Enter an amount.')
    })

    it('restores amount and currency on reset without callbacks and respects a cancelled reset', async () => {
      const [onValueChange, onCurrencyChange] = [vi.fn(), vi.fn()]
      await start({ ...choice, defaultValue: '5', onValueChange, onCurrencyChange })
      await fire(select(), 'JPY', 'change')
      await fire(input(), 'nonsense', 'input', 'change')
      onValueChange.mockClear()
      onCurrencyChange.mockClear()
      const cancel = (event: Event) => event.preventDefault()
      form().addEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([shown(), select().value]).toEqual(['nonsense', 'JPY'])
      form().removeEventListener('reset', cancel)
      form().reset()
      await settle()
      expect([shown(), select().value, submitted(), part('error').hidden]).toEqual(['5,00', 'UAH', ['5.00', 'UAH'], true])
      expect([onValueChange.mock.calls, onCurrencyChange.mock.calls]).toEqual([[], []])
    })

    it('excludes a disabled field and keeps a read-only amount submitted but locked', async () => {
      const props = { ...choice, defaultValue: '5' }
      const view = await start({ ...props, disabled: true })
      expect([input().disabled, select().disabled, ...steppers().map(button => button.disabled), submitted()])
        .toEqual([true, true, true, true, [null, null]])
      await view.update({ ...props, readOnly: true })
      await settle()
      expect([input().disabled, input().readOnly, select().disabled, steppers().length, submitted()])
        .toEqual([false, true, true, 0, ['5.00', 'UAH']])
      await view.update(props)
      await settle()
      expect([input().readOnly, select().disabled, steppers().length]).toEqual([false, false, 2])
    })

    it('uses ARIA validation in a novalidate form', async () => {
      await start({ ...fixed, required: true })
      form().noValidate = true
      await settle()
      expect([input().required, input().getAttribute('aria-required'), part('error').textContent]).toEqual([false, 'true', 'Enter an amount.'])
      expect(form().checkValidity()).toBe(true)
    })

    it('shows the application error and translated text', async () => {
      const labels = { currency: 'Валюта', increase: 'Збільшити суму', decrease: 'Зменшити суму' }
      await start({ ...choice, label: 'Ціна', labels, errorMessage: 'Ціна вже змінилася' })
      expect([select().getAttribute('aria-label'), ...steppers().map(button => button.getAttribute('aria-label'))])
        .toEqual(['Ціна: Валюта', 'Ціна: Збільшити суму', 'Ціна: Зменшити суму'])
      expect([description(), input().getAttribute('aria-invalid')]).toEqual(['Ціна вже змінилася', 'true'])
    })

    it.runIf(controlled)('restores what the owner rejects and follows what it accepts', async () => {
      const [onValueChange, onCurrencyChange] = [vi.fn(), vi.fn()]
      const props = { ...choice, value: '5', currency: 'UAH', onValueChange, onCurrencyChange }
      const view = await start(props)
      await fire(input(), '9', 'input', 'change')
      await fire(select(), 'EUR', 'input', 'change')
      expect([onValueChange.mock.calls, onCurrencyChange.mock.calls]).toEqual([[['9.00']], [['EUR']]])
      expect([shown(), select().value, submitted(), part('status').textContent]).toEqual(['5,00', 'UAH', ['5.00', 'UAH'], ''])
      await view.update({ ...props, value: '7', currency: 'EUR' })
      await settle()
      expect([shown(), select().value, submitted()]).toEqual(['7,00', 'EUR', ['7.00', 'EUR']])
      // An accepted partial edit keeps the text under the caret.
      await fire(input(), '7,5', 'input')
      await view.update({ ...props, value: '7.50', currency: 'EUR' })
      await settle()
      expect([shown(), submitted()[0]]).toEqual(['7,5', '7.50'])
    })

    it('announces the first and the last amount while an arrow key is held', async () => {
      await start({ ...fixed, defaultValue: '1' })
      const status = () => part('status').textContent!.replace(/[\u00a0\u202f]/g, ' ')
      const hold = async (times: number) => {
        for (let press = 0; press < times; press++) {
          input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
          await settle()
        }
      }
      await hold(5)
      expect([shown(), status()]).toEqual(['6,00', expect.stringContaining('2,00')])
      await vi.advanceTimersByTimeAsync(1000)
      await settle()
      expect(status()).toContain('6,00')
    })
  })
}
