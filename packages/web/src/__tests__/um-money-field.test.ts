import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { moneyFieldContract } from '../../../core/test-support/money-field-contract.js'
import type { MoneyFieldContractProps } from '../../../core/test-support/money-field-contract.js'
import { UmMoneyField } from '../elements/um-money-field.js'

beforeAll(() => {
  if (!customElements.get('um-money-field')) customElements.define('um-money-field', UmMoneyField)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof MoneyFieldContractProps, string>> = {
  defaultValue: 'default-value', defaultCurrency: 'default-currency', currencyName: 'currency-name', allowNegative: 'allow-negative', hideStepper: 'hide-stepper',
  readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
}

function apply(field: UmMoneyField, { currencies, labels, onValueChange: _, onCurrencyChange: __, ...props }: MoneyFieldContractProps, previous: MoneyFieldContractProps = {}) {
  if (currencies) field.setAttribute('currencies', currencies.join(' '))
  else field.removeAttribute('currencies')
  field.labels = labels
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { currencies, labels, onValueChange: _, onCurrencyChange: __ }) continue
    const value = props[key]
    const name = attributes[key] ?? key
    if (value === undefined || value === false) field.removeAttribute(name)
    else field.setAttribute(name, value === true ? '' : String(value))
  }
}

// Attributes set the initial amount and events report edits, so there is no controlled owner to test.
moneyFieldContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-money-field') as UmMoneyField
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  field.addEventListener('um-currency-change', event => {
    current.onCurrencyChange?.((event as CustomEvent<{ currency: string }>).detail.currency)
  })
  apply(field, initial)
  const form = document.createElement('form')
  form.append(field)
  host.append(form)
  return {
    update(next) {
      apply(field, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

it('sets its value and currency from code and tolerates an unfinished currency list', () => {
  document.body.innerHTML = '<um-money-field value="5" currency="UAH" currencies="UAH, usd  EUR," locale="en-US"></um-money-field>'
  const field = document.querySelector<UmMoneyField>('um-money-field')!
  const input = field.querySelector<HTMLInputElement>('.money-field-input')!
  expect([...field.querySelector('select')!.options].map(option => option.value)).toEqual(['UAH', 'USD', 'EUR'])
  input.value = 'typed'
  field.value = '5'
  field.currency = 'USD'
  expect([field.value, input.value, field.currency, field.querySelector('select')!.value]).toEqual(['5.00', '5.00', 'USD', 'USD'])
  field.setAttribute('currencies', '')
  expect([field.querySelector('select'), field.querySelector('.money-field-symbol')!.textContent]).toEqual([null, '$'])
})

it('keeps focus in the field when its parts change', () => {
  document.body.innerHTML = '<um-money-field value="5" currency="USD" locale="en-US" label="Price"></um-money-field>'
  const field = document.querySelector<UmMoneyField>('um-money-field')!
  field.focus()
  field.setAttribute('currencies', 'USD EUR')
  field.setAttribute('hide-stepper', '')
  field.setAttribute('label-placement', 'inside')
  expect(document.activeElement).toBe(field.querySelector('.money-field-input'))
  expect(field.querySelector('.number-input-field-wrapper > label')!.textContent).toBe('Price')
})

it('keeps its value and one set of listeners when moved to another form', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  const field = document.createElement('um-money-field') as UmMoneyField
  field.setAttribute('name', 'price')
  const change = vi.fn()
  field.addEventListener('um-value-change', change)
  first.append(field)
  field.querySelector<HTMLButtonElement>('.number-input-stepper')!.click()
  second.append(field)
  expect(new FormData(second).get('price')).toBe('1.00')
  field.querySelector<HTMLButtonElement>('.number-input-stepper')!.click()
  expect(change).toHaveBeenCalledTimes(2)
  expect(field.querySelectorAll('.money-field')).toHaveLength(1)
})
