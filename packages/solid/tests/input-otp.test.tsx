import { render } from '@solidjs/web'
import { flush } from 'solid-js'
import { afterEach, expect, it, vi } from 'vitest'
import { InputOTP } from '../src/input-otp.js'

afterEach(() => { vi.useRealTimers(); document.body.replaceChildren() })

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

it('accepts full code length on the first cell for one-time-code autofill and rejects non-digits', () => {
  const container = document.createElement('div')
  document.body.append(container)
  const changes: string[] = []
  const completed: string[] = []
  const dispose = render(() => (
    <form>
      <InputOTP
        length={6}
        name="otp"
        defaultValue="12"
        onChange={value => changes.push(value)}
        onComplete={value => completed.push(value)}
      />
    </form>
  ), container)
  flush()

  const form = container.querySelector('form')!
  const cells = [...container.querySelectorAll<HTMLInputElement>('.input-otp-cell')]
  expect(cells[0]!.autocomplete).toBe('one-time-code')
  expect(cells[0]!.maxLength).toBe(6)
  expect(cells.slice(1).every(cell => cell.maxLength === 1 && cell.autocomplete === 'off')).toBe(true)

  cells[0]!.value = '123456'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  flush()
  expect(cells.map(c => c.value)).toEqual(['1', '2', '3', '4', '5', '6'])
  expect(changes).toEqual(['123456'])
  expect(completed).toEqual(['123456'])
  expect(new FormData(form).get('otp')).toBe('123456')

  // Non-digit input in cell 0 is rejected without corrupting cell 0.
  cells[0]!.value = '1a'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  flush()
  expect(cells.map(c => c.value)).toEqual(['1', '2', '3', '4', '5', '6'])
  expect(changes).toEqual(['123456'])

  // Native form reset restores the starting defaultValue.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  form.reset()
  vi.runAllTimers()
  flush()
  expect(cells.map(c => c.value)).toEqual(['1', '2', '', '', '', ''])
  expect(new FormData(form).get('otp')).toBe('12')
  dispose()
})
