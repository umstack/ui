import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AutocompleteItemsHarness from './AutocompleteItemsHarness.svelte'

let view: ReturnType<typeof mountHarness>

function mountHarness() {
  const component = mount(AutocompleteItemsHarness, { target: document.body })
  flushSync()
  return component
}

beforeEach(() => {
  for (const method of ['showPopover', 'hidePopover'] as const) {
    Object.defineProperty(HTMLElement.prototype, method, { configurable: true, value: vi.fn() })
  }
  view = mountHarness()
})
afterEach(async () => {
  await unmount(view)
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
})

const single = () => document.querySelector<HTMLElement>('[data-single]')!
const values = (selector = '.autocomplete-item') =>
  [...single().querySelectorAll<HTMLElement>(selector)].map(option => option.dataset.value)

function press(input: HTMLInputElement, key: string) {
  input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  flushSync()
}

it('reflects items edited in place, with and without a query', () => {
  const input = single().querySelector('input')!
  view.rename(1, 'Blueberry')
  flushSync()
  expect(single().querySelector('[data-value="b"]')!.textContent).toContain('Blueberry')
  expect([...document.querySelectorAll('[data-multiple] [role="option"]')].map(o => o.textContent!.trim()))
    .toEqual(['Apple', 'Blueberry'])

  input.value = 'ap'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
  expect(values()).toEqual(['a'])

  view.rename(1, 'Apricot')
  flushSync()
  expect(values()).toEqual(['a', 'b'])

  view.swap(0, { value: 'c', label: 'Cherry' })
  flushSync()
  expect(values()).toEqual(['b'])
})

it('keeps the active option when the list is replaced and clears it when out of range', () => {
  const input = single().querySelector('input')!
  input.focus()
  flushSync()
  press(input, 'ArrowDown')
  press(input, 'ArrowDown')
  expect(values('[data-active]')).toEqual(['b'])

  view.replace([{ value: 'a', label: 'Apple' }, { value: 'c', label: 'Cherry' }])
  flushSync()
  expect(values('[data-active]')).toEqual(['c'])
  expect(input.getAttribute('aria-activedescendant')).toBe(single().querySelector('[data-active]')!.id)

  view.replace([{ value: 'a', label: 'Apple' }])
  flushSync()
  expect(values('[data-active]')).toEqual([])
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
})
