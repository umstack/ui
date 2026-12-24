import { render } from '@solidjs/web'
import { flush } from 'solid-js'
import { afterEach, expect, it } from 'vitest'
import { InputOTP } from '../src/input-otp.js'

afterEach(() => document.body.replaceChildren())

function mount(readOnly: boolean) {
  const container = document.createElement('div'); document.body.append(container)
  const changes: string[] = []
  const dispose = render(() => <InputOTP length={6} defaultValue="1234" readOnly={readOnly} onChange={value => changes.push(value)} />, container)
  const cells = [...container.querySelectorAll('input')]
  return { cells, changes, dispose, text: () => cells.map(cell => cell.value).join('') }
}

function paste(target: HTMLElement, text: string) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
  target.dispatchEvent(event)
  flush()
}

it('keeps a read-only code unchanged on paste and Backspace', () => {
  const { cells, changes, dispose, text } = mount(true)
  paste(cells[0]!, '999999')
  cells[4]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  expect(text()).toBe('1234')
  expect(changes).toEqual([])
  dispose()
})

it('ignores pasted text without digits instead of clearing the code', () => {
  const { cells, changes, dispose, text } = mount(false)
  paste(cells[0]!, 'not a code')
  expect(text()).toBe('1234')
  paste(cells[0]!, '98-76-54')
  expect(text()).toBe('987654')
  expect(changes).toEqual(['987654'])
  dispose()
})

it('preserves positional cells, submits hidden name value, and fires onComplete once per completed code', () => {
  const container = document.createElement('div')
  document.body.append(container)
  const completed: string[] = []
  const dispose = render(() => (
    <form>
      <InputOTP name="otp" length={4} onComplete={(code) => completed.push(code)} />
    </form>
  ), container)
  flush()

  const form = container.querySelector('form')!
  const cells = [...container.querySelectorAll<HTMLInputElement>('.input-otp-cell')]

  // Typing in cell 2 keeps cell 0 and 1 empty instead of shifting left.
  cells[2]!.value = '7'
  cells[2]!.dispatchEvent(new Event('input', { bubbles: true }))
  flush()
  expect(cells.map(c => c.value)).toEqual(['', '', '7', ''])

  // Fill remaining cells and verify submitted value and onComplete dedupe.
  cells[0]!.value = '1'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  cells[1]!.value = '2'
  cells[1]!.dispatchEvent(new Event('input', { bubbles: true }))
  cells[3]!.value = '9'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  flush()

  expect(new FormData(form).get('otp')).toBe('1279')
  expect(completed).toEqual(['1279'])

  // Re-entering the same digit does not duplicate onComplete.
  cells[3]!.value = '9'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  flush()
  expect(completed).toEqual(['1279'])
  dispose()
})
