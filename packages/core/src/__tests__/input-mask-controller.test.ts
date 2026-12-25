import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InputMaskController } from '../input-mask-controller.js'
import type { InputMaskOptions } from '../input-mask-controller.js'
import type { InputMaskValue } from '../input-mask.js'
import { typeInto } from './type-into.js'

let form: HTMLFormElement
let input: HTMLInputElement
let hidden: HTMLInputElement
let controller: InputMaskController | undefined
let changes: InputMaskValue[]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  document.body.innerHTML = '<form><input><input type="hidden" name="code"></form>'
  form = document.querySelector('form')!
  ;[input, hidden] = form.querySelectorAll('input') as unknown as [HTMLInputElement, HTMLInputElement]
  changes = []
})
afterEach(() => {
  controller?.dispose()
  document.body.replaceChildren()
  vi.useRealTimers()
})

const start = (options: InputMaskOptions) => {
  controller = new InputMaskController(input, options, { hiddenInput: hidden, onValueChange: value => changes.push(value) })
  input.focus()
  input.setSelectionRange(input.value.length, input.value.length)
  return controller
}
const caretText = () => `${input.value.slice(0, input.selectionStart!)}|${input.value.slice(input.selectionEnd!)}`
const press = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  input.dispatchEvent(event)
  return event
}

describe('InputMaskController', () => {
  it('updates the field, the form value, and validity before reporting', () => {
    const seen: unknown[] = []
    controller = new InputMaskController(input, { mask: 'date', incompleteMessage: 'Доповніть дату' }, {
      hiddenInput: hidden,
      onValueChange: value => seen.push([value, input.value, new FormData(form).get('code'), input.validationMessage]),
    })
    input.focus()
    typeInto(input, '1203')
    typeInto(input, '2024')
    expect(seen).toHaveLength(8)
    expect(seen[2]).toEqual([{ value: '120', masked: '12.0', complete: false }, '12.0', '120', 'Доповніть дату'])
    expect(seen[7]).toEqual([{ value: '12032024', masked: '12.03.2024', complete: true }, '12.03.2024', '12032024', ''])
  })

  it('keeps the caret in place for edits in the middle and says nothing about refused keys', () => {
    start({ mask: 'edrpou', defaultValue: '1245' })
    input.setSelectionRange(2, 2)
    typeInto(input, '3')
    expect(caretText()).toBe('123|45')
    typeInto(input, 'щ')
    expect(caretText()).toBe('123|45')
    expect(changes).toHaveLength(1)
    typeInto(input, '', { inputType: 'deleteContentForward' })
    expect(caretText()).toBe('123|5')
  })

  it('leaves text alone while an input method composes it', () => {
    start({ mask: '@@ ##' })
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    input.value = 'но1'
    input.setSelectionRange(3, 3)
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, inputType: 'insertCompositionText' }))
    expect([input.value, changes.length]).toEqual(['но1', 0])
    input.dispatchEvent(new CompositionEvent('compositionend'))
    // Safari sends its last input event after the composition has ended.
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromComposition' }))
    expect(changes.map(change => change.masked)).toEqual(['но 1'])
  })

  it.each([['input', 'change'], ['change']])('accepts autofill reported through %s', (...events) => {
    start({ mask: 'date', defaultValue: '01012000' })
    input.blur()
    input.value = '1990-05-12'
    for (const name of events) input.dispatchEvent(new Event(name, { bubbles: true }))
    expect(changes).toEqual([{ value: '12051990', masked: '12.05.1990', complete: true }])
  })

  it('refuses a pasted foreign IBAN and keeps the current text', () => {
    start({ mask: 'iban', defaultValue: 'UA21' })
    input.select()
    typeInto(input, 'DE89 3704 0044 0532 0130 00', { inputType: 'insertFromPaste' })
    expect([input.value, input.selectionStart, input.selectionEnd, changes.length]).toEqual(['UA21', 0, 4, 0])
  })

  it('undoes and redoes runs of typing, with a Ukrainian layout and from the menu', () => {
    start({ mask: 'date' })
    for (const digit of '1203') typeInto(input, digit)
    typeInto(input, '2024', { inputType: 'insertFromPaste', whole: true })
    const inputs: string[] = []
    form.addEventListener('input', event => inputs.push((event as InputEvent).inputType))
    expect(press('я', { ctrlKey: true, code: 'KeyZ' }).defaultPrevented).toBe(true)
    expect(input.value).toBe('12.03')
    press('z', { metaKey: true })
    expect([input.value, hidden.value]).toEqual(['', ''])
    press('z', { metaKey: true })
    press('Z', { metaKey: true, shiftKey: true })
    expect(caretText()).toBe('12.03|')
    press('н', { ctrlKey: true, code: 'KeyY' })
    expect(input.value).toBe('12.03.2024')
    const menu = new InputEvent('beforeinput', { inputType: 'historyUndo', cancelable: true })
    input.dispatchEvent(menu)
    expect([menu.defaultPrevented, input.value]).toEqual([true, '12.03'])
    expect(inputs).toEqual(['historyUndo', 'historyUndo', 'historyRedo', 'historyRedo', 'historyUndo'])
    expect(changes.at(-1)!.value).toBe('1203')
  })

  it('returns to the state before an edit that the owner refuses', () => {
    let value = '12'
    const mask = 'edrpou'
    controller = new InputMaskController(input, { mask, value }, {
      onValueChange: next => { if (!next.value.includes('9')) value = next.value },
      onSettle: () => controller!.update({ mask, value }),
    })
    input.focus()
    input.setSelectionRange(1, 1)
    typeInto(input, '3')
    typeInto(input, '4')
    typeInto(input, '9')
    expect(caretText()).toBe('134|2')
    press('z', { ctrlKey: true })
    expect([caretText(), value]).toEqual(['1|2', '12'])
  })

  it('follows an owner value, a new mask, and a changed definition object', () => {
    start({ mask: { pattern: '##-##' }, value: '1234' })
    controller!.update({ mask: { pattern: '##-##' }, value: '5678' })
    expect(input.value).toBe('56-78')
    controller!.update({ mask: '# ##', value: '5678' })
    expect([input.value, hidden.value, changes.length]).toEqual(['5 67', '567', 0])
  })

  it('submits the shown text on request and restores its default on reset', () => {
    start({ mask: 'date', defaultValue: '12032024', submitValue: 'masked' })
    expect(hidden.value).toBe('12.03.2024')
    typeInto(input, '', { inputType: 'deleteContentBackward' })
    form.addEventListener('reset', event => event.preventDefault(), { once: true })
    form.reset()
    vi.runAllTimers()
    expect(input.value).toBe('12.03.202')
    form.reset()
    vi.runAllTimers()
    expect([input.value, hidden.value, input.validity.valid]).toEqual(['12.03.2024', '12.03.2024', true])
  })

  it('reports one native change after an edit and leaves a read-only field alone', () => {
    const change = vi.fn()
    form.addEventListener('change', change)
    start({ mask: 'date' })
    typeInto(input, '123')
    input.blur()
    input.focus()
    input.blur()
    expect(change).toHaveBeenCalledOnce()
    input.readOnly = true
    input.value = '99'
    input.dispatchEvent(new Event('input'))
    press('z', { ctrlKey: true })
    expect(input.value).toBe('12.3')
  })

  it('stops listening when disposed', () => {
    start({ mask: 'date' }).dispose()
    typeInto(input, '1a')
    expect([input.value, changes.length]).toEqual(['1a', 0])
  })
})
