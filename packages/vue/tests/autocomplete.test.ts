import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import Autocomplete from '../src/Autocomplete.vue'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

it('filters options, updates active option on ArrowDown/ArrowUp, and selects via delegated click', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const items = ref([
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'Apricot' },
    { value: 'c', label: 'Banana' },
  ])
  const selected: Array<[string, string]> = []
  const app = createApp({
    render: () => h(Autocomplete, {
      ariaLabel: 'Fruit',
      items: items.value,
      onSelectionChange: (val: string, label: string) => selected.push([val, label]),
    }),
  })
  app.mount(container)
  await nextTick()

  const input = container.querySelector<HTMLInputElement>('input')!
  input.focus()
  await nextTick()

  input.value = 'ap'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  const options = [...container.querySelectorAll<HTMLElement>('.autocomplete-item')]
  expect(options.map(o => o.dataset.value)).toEqual(['a', 'b'])

  // Reuse normalized labels on subsequent keystroke.
  const lowerSpy = vi.spyOn(String.prototype, 'toLowerCase')
  input.value = 'app'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(lowerSpy.mock.contexts.filter(v => String(v) === 'Apple')).toHaveLength(0)
  lowerSpy.mockRestore()

  // ArrowDown activates option 0 and sets aria-activedescendant.
  input.value = 'ap'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  const activeOpts = [...container.querySelectorAll<HTMLElement>('.autocomplete-item')]
  expect(activeOpts[0]!.getAttribute('data-active')).toBe('true')
  expect(input.getAttribute('aria-activedescendant')).toBe(activeOpts[0]!.id)

  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  expect(activeOpts[0]!.hasAttribute('data-active')).toBe(false)
  expect(activeOpts[1]!.getAttribute('data-active')).toBe('true')
  expect(input.getAttribute('aria-activedescendant')).toBe(activeOpts[1]!.id)

  // Delegated click selects the clicked option.
  activeOpts[1]!.click()
  await nextTick()
  expect(selected).toEqual([['b', 'Apricot']])
  expect(input.value).toBe('Apricot')

  app.unmount()
})
