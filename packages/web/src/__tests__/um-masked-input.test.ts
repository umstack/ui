import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { typeInto } from '../../../core/src/__tests__/type-into.js'
import { maskedInputContract } from '../../../core/test-support/masked-input-contract.js'
import type { MaskedInputContractProps } from '../../../core/test-support/masked-input-contract.js'
import type { InputMaskValue } from '@umstack/core'
import { UmMaskedInput } from '../elements/um-masked-input.js'

beforeAll(() => {
  if (!customElements.get('um-masked-input')) customElements.define('um-masked-input', UmMaskedInput)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof MaskedInputContractProps, string>> = {
  defaultValue: 'default-value', submitValue: 'submit-value', incompleteMessage: 'incomplete-message',
  errorMessage: 'error-message', autoComplete: 'autocomplete', readOnly: 'readonly',
}

function apply(field: UmMaskedInput, { onValueChange: _, ...props }: MaskedInputContractProps, previous: Partial<MaskedInputContractProps> = {}) {
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if ((key as string) === 'onValueChange') continue
    const value = props[key]
    const name = attributes[key] ?? key
    if (value === undefined || value === false) field.removeAttribute(name)
    else field.setAttribute(name, value === true ? '' : String(value))
  }
}

// Attributes set the first value and events report edits, so there is no controlled owner to test.
maskedInputContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-masked-input') as UmMaskedInput
  field.addEventListener('um-value-change', event => {
    const { detail } = event as CustomEvent<InputMaskValue>
    current.onValueChange?.(detail.value, detail)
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

it('takes a definition and a value from code', () => {
  const field = document.createElement('um-masked-input') as UmMaskedInput
  field.mask = { pattern: 'HH-HH', slots: { H: /[0-9a-f]/ } }
  field.value = 'a1b'
  document.body.append(field)
  const input = field.querySelector<HTMLInputElement>('.input')!
  expect([input.value, field.value, field.maskedValue, field.complete]).toEqual(['a1-b', 'a1b', 'a1-b', false])
  input.setSelectionRange(4, 4)
  typeInto(input, '2')
  expect([field.value, field.complete]).toEqual(['a1b2', true])
  field.value = 'a1b'
  expect(input.value).toBe('a1-b')
})

it('keeps its value and one set of listeners when moved to another form', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  first.innerHTML = '<um-masked-input mask="edrpou" name="code" default-value="12"></um-masked-input>'
  const field = first.firstElementChild as UmMaskedInput
  const input = field.querySelector<HTMLInputElement>('.input')!
  const change = vi.fn()
  field.addEventListener('um-value-change', change)
  typeInto(input, '3')
  second.append(field)
  expect(new FormData(second).get('code')).toBe('123')
  typeInto(input, '4')
  expect([field.value, change.mock.calls.length]).toEqual(['1234', 2])
})
