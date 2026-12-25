import { afterEach, beforeAll } from 'vitest'
import { repeatableControl } from '@umstack/core'
import { repeatableRowContentContract, repeatableRowsContract } from '../../../core/test-support/repeatable-rows-contract.js'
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

const mount = (renderRow?: UmRepeatableRows['renderRow']) => (host: HTMLElement, initial: RepeatableRowsContractProps) => {
  let current = initial
  const field = document.createElement('um-repeatable-rows') as UmRepeatableRows
  field.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: import('@umstack/core').RepeatableRowValues[] }>).detail.value)
  })
  field.renderRow = renderRow
  apply(field, initial)
  const form = document.createElement('form')
  form.append(field)
  host.append(form)
  return {
    update(next: RepeatableRowsContractProps) {
      apply(field, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}

const renderRow: UmRepeatableRows['renderRow'] = (row, content) => {
  if (!content.firstChild) {
    const bio = document.createElement('textarea')
    bio.setAttribute('aria-label', 'Biography')
    const lead = Object.assign(document.createElement('input'), { type: 'checkbox', value: 'yes' })
    lead.setAttribute('aria-label', 'Leads the team')
    content.append(bio, lead, document.createElement('output'))
  }
  const [bio, lead, output] = content.children as unknown as [HTMLElement, HTMLElement, HTMLElement]
  for (const [control, field] of [[bio, 'bio'], [lead, 'lead']] as const) {
    for (const [attribute, value] of Object.entries(repeatableControl(row, field))) control.setAttribute(attribute, String(value))
  }
  output.textContent = row.values.bio ?? ''
}

repeatableRowsContract('Web', mount(), { controlled: false })
repeatableRowContentContract('Web', mount(renderRow))
