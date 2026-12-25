import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { transferListContract } from '../../../core/test-support/transfer-list-contract.js'
import type { TransferListContractProps } from '../../../core/test-support/transfer-list-contract.js'
import { UmTransferList } from '../elements/um-transfer-list.js'

beforeAll(() => {
  if (!customElements.get('um-transfer-list')) customElements.define('um-transfer-list', UmTransferList)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof TransferListContractProps, string>> = {
  defaultValue: 'default-value', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
}

function apply(list: UmTransferList, { items, labels, onValueChange: _, ...props }: TransferListContractProps, previous: Partial<TransferListContractProps> = {}) {
  list.items = items
  list.labels = labels
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { items, labels, onValueChange: _ }) continue
    const value = props[key]
    const name = attributes[key] ?? key
    if (value === undefined || (value === false && key !== 'searchable')) list.removeAttribute(name)
    else list.setAttribute(name, value === true ? '' : Array.isArray(value) ? JSON.stringify(value) : String(value))
  }
}

// Attributes set the initial choice and events report edits, so there is no controlled owner to test.
transferListContract('Web', (host, initial) => {
  let current = initial
  const list = document.createElement('um-transfer-list') as UmTransferList
  list.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string[] }>).detail.value)
  })
  apply(list, initial)
  const form = document.createElement('form')
  form.append(list)
  host.append(form)
  return {
    update(next) {
      apply(list, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

it('reads JSON items, ignores malformed entries, and sets its value from code', () => {
  document.body.innerHTML = `<form><um-transfer-list name="who" value='["b"]'
    items='[{"value":"a","label":"Anna"}, null, 4, {"label":"none"}, {"value":"b"}]'></um-transfer-list></form>`
  const list = document.querySelector<UmTransferList>('um-transfer-list')!
  const labels = (side: string) => [...list.querySelectorAll(`[data-side="${side}"] [role="option"]`)].map(option => option.textContent)
  expect([labels('available'), labels('chosen')]).toEqual([['Anna'], ['b']])
  list.value = ['a']
  expect([list.value, new FormData(document.querySelector('form')!).getAll('who')]).toEqual([['a'], ['a']])
  list.setAttribute('items', 'not json')
  expect([labels('available'), labels('chosen')]).toEqual([[], []])
})

it('keeps its value and one set of listeners when moved to another form', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  const list = document.createElement('um-transfer-list') as UmTransferList
  list.setAttribute('name', 'who')
  list.items = [{ value: 'a', label: 'Anna' }, { value: 'b', label: 'Bohdan' }]
  const change = vi.fn()
  list.addEventListener('um-value-change', change)
  const add = () => {
    list.querySelector<HTMLElement>('[data-side="available"] [role="option"]')!.click()
    list.querySelector<HTMLElement>('[data-transfer-action="add"]')!.click()
  }
  first.append(list)
  add()
  second.append(list)
  expect(new FormData(second).getAll('who')).toEqual(['a'])
  add()
  expect(change).toHaveBeenCalledTimes(2)
  expect(list.querySelectorAll('.transfer-list')).toHaveLength(1)
})

it('still moves focus and announces when the handler writes the value back', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    const list = document.createElement('um-transfer-list') as UmTransferList
    list.items = [{ value: 'a', label: 'Anna' }]
    list.addEventListener('um-value-change', event => { list.value = (event as CustomEvent<{ value: string[] }>).detail.value })
    document.body.append(list)
    const items = (side: string) => list.querySelector<HTMLElement>(`[data-side="${side}"] .transfer-list-items`)!
    items('available').focus()
    items('available').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await vi.advanceTimersByTimeAsync(100)
    expect(document.activeElement).toBe(items('chosen'))
    expect(document.querySelector('[data-um-announcer]')?.textContent).toBe('Anna moved to Chosen.')
  } finally {
    vi.useRealTimers()
  }
})
