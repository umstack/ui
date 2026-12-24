import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { colorPickerContract } from '../../../core/test-support/color-picker-contract.js'
import type { ColorPickerContractProps } from '../../../core/test-support/color-picker-contract.js'
import { UmColorPicker } from '../elements/um-color-picker.js'

beforeAll(() => {
  if (!customElements.get('um-color-picker')) customElements.define('um-color-picker', UmColorPicker)
})
afterEach(() => document.body.replaceChildren())

const attributes: Partial<Record<keyof ColorPickerContractProps, string>> = {
  defaultValue: 'default-value', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
}

function apply(picker: UmColorPicker, { swatches, labels, onValueChange: _, ...props }: ColorPickerContractProps, previous: ColorPickerContractProps = {}) {
  picker.swatches = swatches
  picker.labels = labels
  for (const key of new Set([...Object.keys(previous), ...Object.keys(props)]) as Set<keyof typeof props>) {
    if (key in { swatches, labels, onValueChange: _ }) continue
    const value = props[key]
    const name = attributes[key] ?? key
    if (value === undefined || value === false) picker.removeAttribute(name)
    else picker.setAttribute(name, value === true ? '' : String(value))
  }
}

// Attributes set the initial color and events report edits, so there is no controlled owner to test.
colorPickerContract('Web', (host, initial) => {
  let current = initial
  const picker = document.createElement('um-color-picker') as UmColorPicker
  picker.addEventListener('um-value-change', event => {
    current.onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  apply(picker, initial)
  const form = document.createElement('form')
  form.append(picker)
  host.append(form)
  return {
    update(next) {
      apply(picker, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

it('reads JSON swatches, ignores malformed entries, and sets its value from code', () => {
  document.body.innerHTML = `<um-color-picker value="#ff0000" full-width
    swatches='["blue", {"value":"#0f0","label":"Lime"}, 4, null, {"label":"none"}, "blurple"]'></um-color-picker>`
  const picker = document.querySelector<UmColorPicker>('um-color-picker')!
  const labels = () => [...picker.querySelectorAll('.color-picker-swatch')].map(button => button.getAttribute('aria-label'))
  expect(labels()).toEqual(['#0000ff', 'Lime'])
  picker.setAttribute('swatches', 'not json')
  expect(labels()).toEqual([])
  picker.querySelector<HTMLInputElement>('.color-picker-input')!.value = 'typed'
  picker.value = '#ff0000'
  expect([picker.value, picker.querySelector<HTMLInputElement>('.color-picker-input')!.value]).toEqual(['#ff0000', '#ff0000'])
})

it('keeps its value and one set of listeners when moved to another form', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  const picker = document.createElement('um-color-picker') as UmColorPicker
  picker.setAttribute('name', 'accent')
  picker.setAttribute('swatches', '["blue","red"]')
  const change = vi.fn()
  picker.addEventListener('um-value-change', change)
  first.append(picker)
  picker.querySelectorAll<HTMLButtonElement>('.color-picker-swatch')[0]!.click()
  second.append(picker)
  expect(new FormData(second).get('accent')).toBe('#0000ff')
  picker.querySelectorAll<HTMLButtonElement>('.color-picker-swatch')[1]!.click()
  expect(change).toHaveBeenCalledTimes(2)
  expect(picker.querySelectorAll('.color-picker')).toHaveLength(1)
})
