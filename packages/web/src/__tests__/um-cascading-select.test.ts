import { afterEach, beforeAll } from 'vitest'
import { cascadingSelectContract } from '../../../core/test-support/cascading-select-contract.js'
import type { CascadingSelectContractProps } from '../../../core/test-support/cascading-select-contract.js'
import { UmCascadingSelect } from '../elements/um-cascading-select.js'

beforeAll(() => {
  if (!customElements.get('um-cascading-select')) customElements.define('um-cascading-select', UmCascadingSelect)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof CascadingSelectContractProps, string>> = {
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

function apply(
  field: UmCascadingSelect,
  { levels, value, defaultValue, loadLevel, labels, onValueChange: _, ...props }: CascadingSelectContractProps,
  previous: Partial<CascadingSelectContractProps> = {},
) {
  field.levels = levels
  field.defaultValue = defaultValue
  if (value !== undefined) field.value = value
  field.loadLevel = loadLevel
  field.labels = labels

  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { levels, value, defaultValue, loadLevel, labels, onValueChange: _ }) continue
    const val = props[key]
    const attrName = attributes[key] ?? key
    if (val === undefined || val === false) field.removeAttribute(attrName)
    else field.setAttribute(attrName, val === true ? '' : String(val))
  }
}

cascadingSelectContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-cascading-select') as UmCascadingSelect
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string[] }>).detail.value)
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
