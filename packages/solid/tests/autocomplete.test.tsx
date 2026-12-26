import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Autocomplete, type AutocompleteProps } from '../src/autocomplete.js'

const disposers: Array<() => void> = []

const FRUITS = [
  { value: 'apple', label: 'Apple', description: 'Crisp red fruit' },
  { value: 'apricot', label: 'Apricot' },
  { value: 'banana', label: 'Banana', disabled: true },
  { value: 'cherry', label: 'Cherry' },
]

beforeEach(() => {
  for (const method of ['showPopover', 'hidePopover'] as const) {
    Object.defineProperty(HTMLElement.prototype, method, { configurable: true, value: vi.fn() })
  }
})

afterEach(() => {
  for (const dispose of disposers.splice(0).reverse()) dispose()
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

function mountAutocomplete(initial: AutocompleteProps = { items: FRUITS }) {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<AutocompleteProps>(initial)
  disposers.push(render(() => <form><Autocomplete {...props()} /></form>, container))
  flush()
  return {
    container,
    form: () => container.querySelector('form')!,
    wrapper: () => container.querySelector<HTMLElement>('.autocomplete-wrapper')!,
    input: () => container.querySelector<HTMLInputElement>('input.autocomplete-input')!,
    listbox: () => container.querySelector<HTMLElement>('[role="listbox"]')!,
    options: () => [...container.querySelectorAll<HTMLElement>('[role="option"]')],
    clearBtn: () => container.querySelector<HTMLButtonElement>('.autocomplete-clear-btn')!,
    toggleBtn: () => container.querySelector<HTMLButtonElement>('.autocomplete-icon')!,
    update(next: Partial<AutocompleteProps>) {
      setProps(prev => ({ ...prev, ...next }))
      flush()
    },
  }
}

function typeQuery(input: HTMLInputElement, query: string) {
  input.value = query
  input.dispatchEvent(new Event('input', { bubbles: true }))
  flush()
}

function pressKey(target: HTMLElement, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  flush()
  return event
}

describe('Solid Autocomplete', () => {
  it('wires combobox/listbox ARIA attributes, filters options, and navigates with ArrowDown, ArrowUp, Enter, and Escape', () => {
    const onSelectionChange = vi.fn()
    const view = mountAutocomplete({
      label: 'Favorite fruit',
      description: 'Start typing to filter.',
      'aria-describedby': 'fruit-hint',
      items: FRUITS,
      onSelectionChange,
    })

    const input = view.input()
    const listbox = view.listbox()
    expect(input.getAttribute('role')).toBe('combobox')
    expect(input.getAttribute('aria-autocomplete')).toBe('list')
    expect(input.getAttribute('aria-haspopup')).toBe('listbox')
    expect(input.getAttribute('aria-controls')).toBe(listbox.id)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.getAttribute('aria-describedby')).toContain('fruit-hint')
    expect(input.getAttribute('aria-describedby')).toContain(`${listbox.id.replace(/-listbox$/, '')}-description`)

    input.focus()
    typeQuery(input, 'ap')
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(view.options().map(o => o.dataset.optionKey)).toEqual(['apple', 'apricot'])

    // ArrowDown moves through matching options and updates aria-activedescendant
    pressKey(input, 'ArrowDown')
    expect(view.options()[0]!.dataset.active).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(view.options()[0]!.id)

    pressKey(input, 'ArrowDown')
    expect(view.options()[1]!.dataset.active).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(view.options()[1]!.id)

    pressKey(input, 'ArrowUp')
    expect(view.options()[0]!.dataset.active).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(view.options()[0]!.id)

    // Enter selects the active option and closes the listbox
    pressKey(input, 'Enter')
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith('apple', 'Apple')
    expect(input.value).toBe('Apple')
    expect(input.getAttribute('aria-expanded')).toBe('false')

    // Reopen and Escape closes without firing another selection change
    pressKey(input, 'ArrowDown')
    expect(input.getAttribute('aria-expanded')).toBe('true')
    pressKey(input, 'Escape')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(onSelectionChange).toHaveBeenCalledTimes(1)
  })

  it('skips disabled options during keyboard navigation and ignores clicks on disabled items', () => {
    const onSelectionChange = vi.fn()
    const view = mountAutocomplete({
      label: 'Fruit',
      items: FRUITS,
      disabledKeys: ['apricot'],
      onSelectionChange,
    })

    const input = view.input()
    input.focus()
    pressKey(input, 'ArrowDown')

    const options = view.options()
    expect(options[1]!.getAttribute('aria-disabled')).toBe('true')
    expect(options[1]!.dataset.disabled).toBe('true')
    expect(options[2]!.getAttribute('aria-disabled')).toBe('true')
    expect(options[2]!.dataset.disabled).toBe('true')

    // First ArrowDown activates Apple; next ArrowDown skips disabled Apricot & Banana and lands on Cherry
    expect(options[0]!.dataset.active).toBe('true')
    pressKey(input, 'ArrowDown')
    expect(options[3]!.dataset.active).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(options[3]!.id)

    // Clicking disabled option does not select it
    options[2]!.click()
    flush()
    expect(onSelectionChange).not.toHaveBeenCalled()

    // Clicking enabled option selects it
    options[3]!.click()
    flush()
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith('cherry', 'Cherry')
    expect(input.value).toBe('Cherry')
  })

  it('enforces controlled value ownership and supports uncontrolled defaultValue, clearable button, and FormData', () => {
    const controlledChange = vi.fn()
    const controlled = mountAutocomplete({
      label: 'Controlled fruit',
      name: 'controlledFruit',
      items: FRUITS,
      value: 'apple',
      onSelectionChange: controlledChange,
    })

    expect(controlled.input().value).toBe('Apple')
    expect(new FormData(controlled.form()).get('controlledFruit')).toBe('apple')

    // Attempt to select Cherry without updating controlled prop -> callback fires, selection remains Apple
    controlled.input().focus()
    pressKey(controlled.input(), 'ArrowDown')
    controlled.options().find(o => o.dataset.optionKey === 'cherry')!.click()
    flush()
    expect(controlledChange).toHaveBeenCalledExactlyOnceWith('cherry', 'Cherry')
    expect(new FormData(controlled.form()).get('controlledFruit')).toBe('apple')

    // Owner updates controlled value
    controlled.update({ value: 'cherry' })
    expect(controlled.input().value).toBe('Cherry')
    expect(new FormData(controlled.form()).get('controlledFruit')).toBe('cherry')

    // Uncontrolled with defaultValue, clearable, and form reset
    for (const dispose of disposers.splice(0).reverse()) dispose()
    document.body.replaceChildren()

    const onSelectionChange = vi.fn()
    const uncontrolled = mountAutocomplete({
      label: 'Fruit',
      name: 'fruit',
      items: FRUITS,
      defaultValue: 'apple',
      clearable: true,
      onSelectionChange,
    })

    expect(uncontrolled.input().value).toBe('Apple')
    expect(new FormData(uncontrolled.form()).get('fruit')).toBe('apple')

    // Clear button empties selection and input
    uncontrolled.clearBtn().click()
    flush()
    expect(uncontrolled.input().value).toBe('')
    expect(new FormData(uncontrolled.form()).get('fruit')).toBeNull()
    expect(onSelectionChange).toHaveBeenCalledWith('', '')

    // Native form reset restores defaultValue
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    uncontrolled.form().reset()
    vi.runAllTimers()
    flush()
    expect(uncontrolled.input().value).toBe('Apple')
    expect(new FormData(uncontrolled.form()).get('fruit')).toBe('apple')
  })

  it('renders error message ARIA wiring and respects disabled and readOnly states', () => {
    const view = mountAutocomplete({
      label: 'Fruit',
      items: FRUITS,
      errorMessage: 'Please pick a fruit',
      required: true,
    })

    const input = view.input()
    expect(view.wrapper().dataset.invalid).toBe('true')
    expect(view.wrapper().dataset.required).toBe('true')
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(view.container.querySelector('.autocomplete-error')?.textContent).toBe('Please pick a fruit')

    view.update({ readOnly: true })
    expect(input.readOnly).toBe(true)
    expect(view.toggleBtn().hidden).toBe(true)

    view.update({ readOnly: false, disabled: true })
    expect(input.disabled).toBe(true)
    expect(view.toggleBtn().disabled).toBe(true)
    expect(view.wrapper().dataset.disabled).toBe('true')
  })
})
