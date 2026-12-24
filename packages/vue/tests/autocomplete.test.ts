import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Autocomplete from '../src/Autocomplete.vue'
import MultiAutocomplete from '../src/MultiAutocomplete.vue'

beforeEach(() => {
  for (const method of ['showPopover', 'hidePopover'] as const) {
    Object.defineProperty(HTMLElement.prototype, method, { configurable: true, value: vi.fn() })
  }
})

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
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

function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

it('reflects items edited in place, with and without a query', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const items = ref([
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'Banana' },
  ])
  const app = createApp({ render: () => h(Autocomplete, { ariaLabel: 'Fruit', items: items.value }) })
  app.mount(container)
  const values = () => [...container.querySelectorAll<HTMLElement>('.autocomplete-item')].map(o => o.dataset.value)
  const input = container.querySelector<HTMLInputElement>('input')!

  items.value[1]!.label = 'Blueberry'
  await nextTick()
  expect(container.querySelector('[data-value="b"]')!.textContent).toContain('Blueberry')

  type(input, 'ap')
  await nextTick()
  expect(values()).toEqual(['a'])

  items.value[1]!.label = 'Apricot'
  await nextTick()
  expect(values()).toEqual(['a', 'b'])

  items.value[0] = { value: 'c', label: 'Cherry' }
  await nextTick()
  expect(values()).toEqual(['b'])
  app.unmount()
})

it('keeps the active option when the parent re-renders with an equal inline list', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const labels = ref(['Apple', 'Banana'])
  const app = createApp({
    render: () => h(Autocomplete, { ariaLabel: 'Fruit', items: labels.value.map(label => ({ value: label, label })) }),
  })
  app.mount(container)
  const input = container.querySelector<HTMLInputElement>('input')!
  input.focus()
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  await nextTick()
  const active = () => [...container.querySelectorAll<HTMLElement>('[data-active]')].map(o => o.dataset.value)
  expect(active()).toEqual(['Banana'])

  labels.value = ['Apple', 'Cherry']
  await nextTick()
  expect(active()).toEqual(['Cherry'])
  expect(input.getAttribute('aria-activedescendant')).toBe(container.querySelector('[data-active]')!.id)

  labels.value = ['Apple']
  await nextTick()
  expect(active()).toEqual([])
  expect(input.hasAttribute('aria-activedescendant')).toBe(false)
  app.unmount()
})

it('reflects MultiAutocomplete items edited in place', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const items = ref([{ value: 'a', label: 'Apple' }, { value: 'b', label: 'Banana' }])
  const app = createApp({
    render: () => h(MultiAutocomplete, { label: 'Fruit', items: items.value, open: true }),
  })
  app.mount(container)
  await nextTick()
  items.value[1]!.label = 'Blueberry'
  await nextTick()
  expect([...container.querySelectorAll('[role="option"]')].map(o => o.textContent!.trim())).toEqual(['Apple', 'Blueberry'])
  app.unmount()
})
