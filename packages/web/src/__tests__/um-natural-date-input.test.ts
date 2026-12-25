import { afterEach, beforeAll, expect, it } from 'vitest'
import { naturalDateInputContract } from '../../../core/test-support/natural-date-input-contract.js'
import type { NaturalDateInputContractProps } from '../../../core/test-support/natural-date-input-contract.js'
import { UmNaturalDateInput } from '../elements/um-natural-date-input.js'

beforeAll(() => {
  if (!customElements.get('um-natural-date-input')) {
    customElements.define('um-natural-date-input', UmNaturalDateInput)
  }
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof NaturalDateInputContractProps, string>> = {
  defaultValue: 'default-value',
  referenceDate: 'reference-date',
  preferFuture: 'prefer-future',
  unavailableDates: 'unavailable-dates',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(
  field: UmNaturalDateInput,
  { unavailableDates, isDateUnavailable, labels, onValueChange: _, ...props }: NaturalDateInputContractProps,
  previous: NaturalDateInputContractProps = {},
) {
  if (unavailableDates) field.setAttribute('unavailable-dates', JSON.stringify(unavailableDates))
  else field.removeAttribute('unavailable-dates')
  field.isDateUnavailable = isDateUnavailable
  field.labels = labels
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { unavailableDates, isDateUnavailable, labels, onValueChange: _ }) continue
    const value = props[key]
    const name = attributes[key] ?? key
    if (value === undefined || value === false) field.removeAttribute(name)
    else field.setAttribute(name, value === true ? '' : String(value))
  }
}

naturalDateInputContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-natural-date-input') as UmNaturalDateInput
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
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

it('updates its value from code and keeps focus while the preview mounts', () => {
  document.body.innerHTML = '<um-natural-date-input reference-date="2026-12-25" locale="uk-UA" label="Date"></um-natural-date-input>'
  const field = document.querySelector<UmNaturalDateInput>('um-natural-date-input')!
  const input = field.querySelector<HTMLInputElement>('.natural-date-input-field')!
  field.focus()
  input.value = 'завтра'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(document.activeElement).toBe(input)
  expect(field.querySelector('.natural-date-input-preview')?.textContent).toContain('2026-12-26')

  field.value = '2026-01-15'
  expect(field.value).toBe('2026-01-15')
  expect(field.querySelector('.natural-date-input-preview')).toBeNull()
})
