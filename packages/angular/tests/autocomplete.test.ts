import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UmAutocomplete } from '../dist/autocomplete.js'

const cleanups: Array<() => void> = []

const FRUITS = [
  { value: 'apple', label: 'Apple', description: 'Crisp red fruit' },
  { value: 'apricot', label: 'Apricot' },
  { value: 'banana', label: 'Banana', disabled: true },
  { value: 'cherry', label: 'Cherry' },
]

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
})

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  app.tick()
  await Promise.resolve()
  app.tick()
  cleanups.push(() => {
    ref.destroy()
    app.destroy()
  })
  return { app, host, ref }
}

describe('Angular UmAutocomplete', () => {
  it('wires combobox/listbox ARIA attributes, filters items by query, and selects via ArrowDown/ArrowUp/Enter and closes on Escape', async () => {
    const selections: Array<{ value: string; label: string }> = []
    const inputs: Array<{ value: string }> = []

    class Host {
      items = FRUITS
      onSelect = (detail: { value: string; label: string }) => selections.push(detail)
      onInput = (detail: { value: string }) => inputs.push(detail)
    }
    Component({
      standalone: true,
      imports: [UmAutocomplete],
      template: `
        <um-autocomplete
          label="Fruit"
          description="Type to filter"
          placeholder="Search fruits"
          [items]="items"
          (selectionChange)="onSelect($event)"
          (inputChange)="onInput($event)"
        />
      `,
    })(Host)

    const { app, host } = await render(Host)
    const input = host.querySelector<HTMLInputElement>('input.autocomplete-input')!
    const label = host.querySelector<HTMLLabelElement>('label.autocomplete-label')!
    const listbox = host.querySelector<HTMLElement>('[role="listbox"]')!
    const helper = host.querySelector<HTMLElement>('.autocomplete-helper')!

    expect(label.htmlFor).toBe(input.id)
    expect(input.getAttribute('role')).toBe('combobox')
    expect(input.getAttribute('aria-autocomplete')).toBe('list')
    expect(input.getAttribute('aria-haspopup')).toBe('listbox')
    expect(input.getAttribute('aria-controls')).toBe(listbox.id)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.getAttribute('aria-describedby')).toBe(helper.id)

    // Typing filters options and opens listbox
    input.value = 'ap'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    app.tick()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    const filtered = () => [...host.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(filtered().map(o => o.dataset.value)).toEqual(['apple', 'apricot'])

    // ArrowDown -> option 0, ArrowDown -> option 1, ArrowUp -> option 0
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    app.tick()
    expect(filtered()[0]!.dataset.active).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(filtered()[0]!.id)

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    app.tick()
    expect(filtered()[1]!.dataset.active).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(filtered()[1]!.id)

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
    app.tick()
    expect(filtered()[0]!.dataset.active).toBe('true')

    // Enter selects Apple and closes
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    app.tick()
    expect(selections).toEqual([{ value: 'apple', label: 'Apple' }])
    expect(input.value).toBe('Apple')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(inputs.at(-1)).toEqual({ value: 'Apple' })

    // Reopen with ArrowDown, then Escape closes without changing selection
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    app.tick()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    app.tick()
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(selections).toHaveLength(1)
  })

  it('ignores clicks and Enter on disabled items and renders emptyContent when no options match', async () => {
    const selections: Array<{ value: string; label: string }> = []

    class Host {
      items = FRUITS
      onSelect = (detail: { value: string; label: string }) => selections.push(detail)
    }
    Component({
      standalone: true,
      imports: [UmAutocomplete],
      template: `
        <um-autocomplete
          label="Fruit"
          emptyContent="Nothing matched"
          [items]="items"
          (selectionChange)="onSelect($event)"
        />
      `,
    })(Host)

    const { app, host } = await render(Host)
    const input = host.querySelector<HTMLInputElement>('input.autocomplete-input')!
    input.dispatchEvent(new FocusEvent('focus'))
    app.tick()

    const options = [...host.querySelectorAll<HTMLElement>('[role="option"]')]
    const disabledOption = options.find(o => o.dataset.value === 'banana')!
    expect(disabledOption.dataset.disabled).toBe('true')

    disabledOption.click()
    app.tick()
    expect(selections).toEqual([])
    expect(input.value).toBe('')

    // Clicking an enabled option succeeds
    const cherryOption = options.find(o => o.dataset.value === 'cherry')!
    cherryOption.click()
    app.tick()
    expect(selections).toEqual([{ value: 'cherry', label: 'Cherry' }])
    expect(input.value).toBe('Cherry')

    // Unmatched query renders emptyContent
    input.value = 'zzz'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    app.tick()
    expect(host.querySelectorAll('[role="option"]')).toHaveLength(0)
    expect(host.querySelector('.autocomplete-empty')?.textContent?.trim()).toBe('Nothing matched')
  })

  it('supports two-way [(value)] binding, clearable button, FormData submission, validation ARIA, and disabled/readOnly guards', async () => {
    const selected = signal('Apple')
    const disabled = signal(false)
    const readOnly = signal(false)
    const errorMessage = signal<string | undefined>(undefined)
    const onSubmit = vi.fn((event: Event) => event.preventDefault())

    class Host {
      items = FRUITS
      selected = selected
      disabled = disabled
      readOnly = readOnly
      errorMessage = errorMessage
      onSubmit = onSubmit
    }
    Component({
      standalone: true,
      imports: [UmAutocomplete],
      template: `
        <form (submit)="onSubmit($event)">
          <um-autocomplete
            name="fruit"
            label="Fruit"
            [(value)]="selected"
            [items]="items"
            [clearable]="true"
            [disabled]="disabled()"
            [readOnly]="readOnly()"
            [errorMessage]="errorMessage()"
            [required]="true"
          />
        </form>
      `,
    })(Host)

    const { app, host } = await render(Host)
    const form = host.querySelector('form')!
    const wrapper = host.querySelector<HTMLElement>('.autocomplete-wrapper')!
    const input = host.querySelector<HTMLInputElement>('input.autocomplete-input')!

    expect(input.value).toBe('Apple')
    expect(wrapper.dataset.hasValue).toBe('true')
    expect(wrapper.dataset.required).toBe('true')
    expect(new FormData(form).get('fruit')).toBe('Apple')

    // Clear button empties value without submitting form
    const clearContainer = host.querySelector<HTMLElement>('.autocomplete-clear')!
    clearContainer.click()
    app.tick()
    expect(selected()).toBe('')
    expect(input.value).toBe('')
    expect(new FormData(form).get('fruit')).toBe('')
    expect(onSubmit).not.toHaveBeenCalled()

    // Close listbox after clearInput focused the input
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    app.tick()
    expect(input.getAttribute('aria-expanded')).toBe('false')

    // Error state sets aria-invalid and helper text
    errorMessage.set('Selection is required')
    app.tick()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(wrapper.dataset.invalid).toBe('true')
    expect(host.querySelector('.autocomplete-error')?.textContent?.trim()).toBe('Selection is required')

    // readOnly hides clear & toggle buttons and prevents focus from opening listbox
    readOnly.set(true)
    app.tick()
    expect(input.readOnly).toBe(true)
    expect(host.querySelector('.autocomplete-clear')).toBeNull()
    expect(host.querySelector('.autocomplete-icon')).toBeNull()
    input.dispatchEvent(new FocusEvent('focus'))
    app.tick()
    expect(input.getAttribute('aria-expanded')).toBe('false')

    // disabled disables input and excludes from FormData
    readOnly.set(false)
    disabled.set(true)
    app.tick()
    expect(input.disabled).toBe(true)
    expect(wrapper.dataset.disabled).toBe('true')
    expect(host.querySelector('.autocomplete-clear')).toBeNull()
    expect(new FormData(form).has('fruit')).toBe(false)
  })
})
