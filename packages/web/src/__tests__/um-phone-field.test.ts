import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { phoneFieldContract } from '../../../core/test-support/phone-field-contract.js'
import type { PhoneFieldContractProps } from '../../../core/test-support/phone-field-contract.js'
import { UmPhoneField } from '../elements/um-phone-field.js'

beforeAll(() => {
  if (!customElements.get('um-phone-field')) customElements.define('um-phone-field', UmPhoneField)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof PhoneFieldContractProps, string>> = {
  defaultValue: 'default-value', defaultCountry: 'default-country', readOnly: 'readonly', errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(field: UmPhoneField, next: PhoneFieldContractProps, previous: PhoneFieldContractProps = {}) {
  field.labels = next.labels
  field.validate = next.validate
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)]) as Set<keyof PhoneFieldContractProps>) {
    const value = next[key]
    if (key === 'labels' || key === 'validate' || typeof (value ?? previous[key]) === 'function') continue
    const name = attributes[key] ?? key
    if (value === undefined || value === false) field.removeAttribute(name)
    else field.setAttribute(name, value === true ? '' : String(value))
  }
}

// Attributes set the initial number and events report edits, so there is no controlled owner to test.
phoneFieldContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-phone-field') as UmPhoneField
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  field.addEventListener('um-country-change', event => {
    current.onCountryChange?.((event as CustomEvent<{ country: string }>).detail.country)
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

it('sets its value from code and keeps one set of listeners when moved to another form', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  const field = document.createElement('um-phone-field') as UmPhoneField
  field.setAttribute('name', 'phone')
  first.append(field)
  const input = field.querySelector<HTMLInputElement>('.phone-field-input')!
  field.value = '+380671234567'
  input.value = 'typed'
  field.value = '+380671234567'
  expect([field.value, field.country, input.value]).toEqual(['+380671234567', 'UA', '67 123 45 67'])
  const change = vi.fn()
  field.addEventListener('um-value-change', change)
  second.append(field)
  expect(new FormData(second).get('phone')).toBe('+380671234567')
  input.value = '67'
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
  expect(change).toHaveBeenCalledOnce()
  expect((change.mock.calls[0]![0] as CustomEvent).detail).toEqual({ value: '+38067', country: 'UA' })
  expect(field.querySelectorAll('.phone-field')).toHaveLength(1)
})
