import { afterEach, beforeAll, expect, it } from 'vitest'
import { tagInputContract } from '../../../core/test-support/tag-input-contract.js'
import type { TagInputContractProps } from '../../../core/test-support/tag-input-contract.js'
import { UmTagInput } from '../elements/um-tag-input.js'

beforeAll(() => {
  if (!customElements.get('um-tag-input')) customElements.define('um-tag-input', UmTagInput)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof TagInputContractProps, string>> = {
  caseSensitive: 'case-sensitive',
  maxTags: 'max-tags',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(
  field: UmTagInput,
  { value, defaultValue, separators, addOnBlur, labels, validate, normalize, onValueChange: _, onReject: __, ...props }: TagInputContractProps,
  previous: TagInputContractProps = {},
) {
  if (defaultValue !== undefined) field.setAttribute('default-value', JSON.stringify(defaultValue))
  else field.removeAttribute('default-value')
  if (value !== undefined) field.value = value
  if (separators !== undefined) field.setAttribute('separators', separators.join(' '))
  else field.removeAttribute('separators')
  field.removeAttribute('add-on-blur')
  if (addOnBlur === false) field.setAttribute('add-on-blur', 'false')
  field.labels = labels
  field.validate = validate
  field.normalizeTag = normalize

  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { value, defaultValue, separators, addOnBlur, labels, validate, normalize, onValueChange: _, onReject: __ }) continue
    const val = props[key]
    const attrName = attributes[key] ?? key
    if (val === undefined || val === false) field.removeAttribute(attrName)
    else field.setAttribute(attrName, val === true ? '' : String(val))
  }
}

tagInputContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-tag-input') as UmTagInput
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string[] }>).detail.value)
  })
  field.addEventListener('um-reject', event => {
    current.onReject?.((event as CustomEvent<{ rejected: import('@umstack/core').TagInputRejection[] }>).detail.rejected)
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

it('updates tags programmatically via the value property', () => {
  document.body.innerHTML = '<form><um-tag-input name="emails" default-value=\'["a@b.com"]\'></um-tag-input></form>'
  const field = document.querySelector<UmTagInput>('um-tag-input')!
  field.value = ['x@y.com', 'z@w.com']
  expect(field.value).toEqual(['x@y.com', 'z@w.com'])
  expect(new FormData(document.querySelector('form')!).getAll('emails')).toEqual(['x@y.com', 'z@w.com'])
})
