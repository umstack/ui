import type { RichSelectOptions, VirtualTableOptions } from '@umstack/core'
import { expect, it } from 'vitest'
import { richSelectContract } from '../../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../../core/test-support/virtual-table-contract.js'
import '../register.js'
import type { UmRichSelect } from '../elements/um-rich-select.js'
import type { UmVirtualTable } from '../elements/um-virtual-table.js'

const properties = new Set(['options', 'columns', 'rows', 'rowKey', 'sort', 'defaultSort', 'selectedKeys', 'defaultSelectedKeys', 'disabledKeys', 'labels'])

/** Lists and objects are properties, everything else is an attribute. */
function apply(element: HTMLElement, props: object) {
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) continue
    const attribute = name === 'readOnly' ? 'readonly' : name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
    if (name === 'defaultSelectedKeys' && element.localName === 'um-rich-select') element.setAttribute(attribute, JSON.stringify(value))
    else if (properties.has(name)) Object.assign(element, { [name]: value })
    else if (value === undefined || value === false) element.removeAttribute(attribute)
    else element.setAttribute(attribute, value === true ? '' : String(value))
  }
}

function makeMount<Options extends object>(tag: string, events: Record<string, (current: Options, detail: never) => void>) {
  return async (initial: Options, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    const element = document.createElement(tag)
    let current = initial
    for (const [type, listener] of Object.entries(events)) element.addEventListener(type, event => listener(current, (event as CustomEvent).detail as never))
    apply(element, initial)
    container.append(element)
    parent.append(container)
    return {
      container,
      flush: () => Promise.resolve(),
      destroy: () => container.remove(),
      async update(next: Partial<Options>) { current = { ...current, ...next }; apply(element, next) },
    }
  }
}

richSelectContract('Web', makeMount<RichSelectOptions>('um-rich-select', {
  'um-selection-change': (current, { keys }: { keys: string[] }) => current.onSelectionChange?.(keys),
}), { controlled: false })
virtualTableContract('Web', makeMount<VirtualTableOptions>('um-virtual-table', {
  'um-sort-change': (current, { sort }: { sort: NonNullable<VirtualTableOptions['sort']> }) => current.onSortChange?.(sort),
  'um-selection-change': (current, { keys }: { keys: string[] }) => current.onSelectionChange?.(keys),
  'um-row-action': (current, { key, row }: { key: string; row: object }) => current.onRowAction?.(key, row),
  'um-range-change': (current, range: { start: number; end: number }) => current.onRangeChange?.(range),
}))

it('takes the choice of um-rich-select from code without an event, before and after it is in the page', () => {
  const element = document.createElement('um-rich-select') as UmRichSelect
  let events = 0
  element.addEventListener('um-selection-change', () => events++)
  element.options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
  element.selectedKeys = ['a']
  document.body.append(element)
  expect(element.querySelector('.catalog-picker-trigger')!.textContent).toBe('A')
  element.selectedKeys = ['b']
  expect(element.querySelector('.catalog-picker-trigger')!.textContent).toBe('B')
  expect([element.selectedKeys, events]).toEqual([['b'], 0])
  element.remove()
})

it('reads the lists of um-virtual-table from attributes, and ignores broken ones', () => {
  document.body.innerHTML = `<um-virtual-table columns='[{"key":"name","label":"Name"}]' rows='[{"id":1,"name":"Olena"}]'></um-virtual-table>`
  const element = document.querySelector('um-virtual-table') as UmVirtualTable
  expect(element.querySelector('[data-row-key="1"]')!.textContent).toBe('Olena')
  element.setAttribute('rows', '{')
  expect(element.querySelector('.virtual-table-empty')).not.toBeNull()
  element.remove()
})
