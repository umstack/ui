import { afterEach, beforeAll } from 'vitest'
import { repeatableRowsContract } from '../../../core/test-support/repeatable-rows-contract.js'
import type { RepeatableRowsContractProps } from '../../../core/test-support/repeatable-rows-contract.js'
import { UmRepeatableRows } from '../elements/um-repeatable-rows.js'

beforeAll(() => {
  if (!customElements.get('um-repeatable-rows')) customElements.define('um-repeatable-rows', UmRepeatableRows)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof RepeatableRowsContractProps, string>> = {
  minRows: 'min-rows',
  maxRows: 'max-rows',
  allowDuplicate: 'allow-duplicate',
  allowReorder: 'allow-reorder',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(
  field: UmRepeatableRows,
  { fields, value, defaultValue, labels, onValueChange: _, ...props }: RepeatableRowsContractProps,
  previous: Partial<RepeatableRowsContractProps> = {},
) {
  field.fields = fields
  field.defaultValue = defaultValue
  if (value !== undefined) field.value = value
  field.labels = labels

  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { fields, value, defaultValue, labels, onValueChange: _ }) continue
    const val = props[key]
    const attrName = attributes[key] ?? key
    if (val === undefined || val === false) field.removeAttribute(attrName)
    else field.setAttribute(attrName, val === true ? '' : String(val))
  }
}

repeatableRowsContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-repeatable-rows') as UmRepeatableRows
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: import('@umstack/core').RepeatableRowValues[] }>).detail.value)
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
