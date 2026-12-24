import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it } from 'vitest'
import InputOTP from '../src/InputOTP.svelte'

afterEach(() => document.body.replaceChildren())

function render(props: Record<string, unknown>) {
  const container = document.createElement('div'); document.body.append(container)
  const app = mount(InputOTP, { target: container, props: { length: 6, value: '1234', ...props } })
  flushSync()
  const cells = [...container.querySelectorAll('input')]
  return { cells, app, text: () => cells.map(cell => cell.value).join('') }
}

function paste(target: HTMLElement, text: string) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
  target.dispatchEvent(event)
  flushSync()
}

it('keeps a read-only code unchanged on paste and Backspace', async () => {
  const { cells, app, text } = render({ readOnly: true })
  paste(cells[0]!, '999999')
  cells[4]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  flushSync()
  expect(text()).toBe('1234')
  await unmount(app)
})

it('ignores pasted text without digits instead of clearing the code', async () => {
  const { cells, app, text } = render({})
  paste(cells[0]!, 'not a code')
  expect(text()).toBe('1234')
  paste(cells[0]!, '98-76-54')
  expect(text()).toBe('987654')
  await unmount(app)
})

it('moves focus to the next cell after a digit', async () => {
  const { cells, app, text } = render({ value: '' })
  cells[0]!.focus()
  cells[0]!.value = '7'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
  expect(text()).toBe('7')
  expect(document.activeElement).toBe(cells[1])
  await unmount(app)
})

it('preserves later digit positions when clearing a middle cell', async () => {
  const { cells, app } = render({})
  cells[1]!.value = ''
  cells[1]!.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
  expect(cells.map(cell => cell.value)).toEqual(['1', '', '3', '4', '', ''])

  cells[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  flushSync()
  expect(cells.map(cell => cell.value)).toEqual(['1', '', '', '4', '', ''])
  await unmount(app)
})

it('distributes multi-digit autofill across cells and submits via FormData when named', async () => {
  const form = document.createElement('form')
  document.body.append(form)
  const app = mount(InputOTP, { target: form, props: { name: 'code', length: 6, value: '' } })
  flushSync()

  const cells = [...form.querySelectorAll<HTMLInputElement>('input.input-otp-cell')]
  expect(cells[0]!.autocomplete).toBe('one-time-code')
  expect(cells[0]!.maxLength).toBe(6)
  expect(cells.slice(1).every(cell => cell.maxLength === 1 && cell.autocomplete === 'off')).toBe(true)

  cells[0]!.value = '654321'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()

  expect(cells.map(cell => cell.value)).toEqual(['6', '5', '4', '3', '2', '1'])
  expect(new FormData(form).get('code')).toBe('654321')

  // Non-digit appended in cell 0 is rejected without leaving multi-char text in cell 0.
  cells[0]!.value = '6a'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
  expect(cells.map(cell => cell.value)).toEqual(['6', '5', '4', '3', '2', '1'])
  expect(new FormData(form).get('code')).toBe('654321')
  await unmount(app)
})

it('calls onComplete once when all digits are entered and again only after the code changes', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const completed: string[] = []
  const app = mount(InputOTP, {
    target: container,
    props: { length: 4, value: '123', onComplete: (code: string) => completed.push(code) },
  })
  flushSync()

  const cells = [...container.querySelectorAll<HTMLInputElement>('input.input-otp-cell')]
  cells[3]!.value = '4'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
  expect(completed).toEqual(['1234'])

  // Pasting the same complete code must not invoke onComplete twice.
  paste(cells[0]!, '1234')
  expect(completed).toEqual(['1234'])

  // Deleting a digit and entering a new final digit invokes onComplete again.
  cells[3]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  flushSync()
  cells[3]!.value = '9'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  flushSync()
  expect(completed).toEqual(['1234', '1239'])

  await unmount(app)
})
