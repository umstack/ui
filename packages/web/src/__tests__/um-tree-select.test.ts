import { afterEach, beforeAll, expect, it } from 'vitest'
import { treeSelectContract } from '../../../core/test-support/tree-select-contract.js'
import type { TreeSelectContractProps } from '../../../core/test-support/tree-select-contract.js'
import { UmTreeSelect } from '../elements/um-tree-select.js'

beforeAll(() => {
  if (!customElements.get('um-tree-select')) customElements.define('um-tree-select', UmTreeSelect)
})
afterEach(() => document.body.replaceChildren())

const properties = ['items', 'loadChildren', 'labels', 'valueLabels'] as const
const attributeName = (key: string) => key === 'readOnly' ? 'readonly' : key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)

function apply(field: UmTreeSelect, props: TreeSelectContractProps, previous: TreeSelectContractProps = {}) {
  field.items = props.items ?? []
  field.loadChildren = props.loadChildren
  field.labels = props.labels
  field.valueLabels = props.valueLabels
  const current: Record<string, unknown> = { ...props }
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)])) {
    if (key === 'onSelectionChange' || (properties as readonly string[]).includes(key)) continue
    const value = current[key]
    const name = attributeName(key)
    if (value === undefined || value === false) field.removeAttribute(name)
    else field.setAttribute(name, value === true ? '' : typeof value === 'string' ? value : JSON.stringify(value))
  }
}

// Attributes set the initial choice and events report edits, so there is no controlled owner to test.
treeSelectContract('Web', (host, initial) => {
  let current = initial
  const field = document.createElement('um-tree-select') as UmTreeSelect
  field.addEventListener('um-selection-change', event => {
    current.onSelectionChange?.((event as CustomEvent<{ selectedKeys: string[] }>).detail.selectedKeys)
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

it('reads JSON items, takes keys from code, and keeps its choice in another form', () => {
  document.body.innerHTML = `<form></form><form><um-tree-select name="groups" selection-mode="multiple" selected-keys='["b"]'
    items='[{"value":"a","label":"A","children":[{"value":"b","label":"B"},{"value":"c","label":"C"}]},{"label":"broken"}]'></um-tree-select></form>`
  const [first, second] = document.querySelectorAll('form')
  const field = document.querySelector<UmTreeSelect>('um-tree-select')!
  expect(new FormData(second).getAll('groups')).toEqual(['b'])
  field.selectedKeys = ['b', 'c']
  expect([field.selectedKeys, field.querySelector('.tree-select-value')!.textContent]).toEqual([['a'], 'A'])
  first!.append(field)
  expect(new FormData(first).getAll('groups')).toEqual(['a'])
  expect(field.querySelectorAll('.tree-select')).toHaveLength(1)
})
