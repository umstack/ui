import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, expect, it } from 'vitest'
import InputOTP from '../src/InputOTP.vue'

afterEach(() => document.body.replaceChildren())

async function mount(props: Record<string, unknown>) {
  const container = document.createElement('div'); document.body.append(container)
  const value = ref('1234')
  const updates: string[] = []
  const app = createApp({
    render: () => h(InputOTP, {
      length: 6, ...props, modelValue: value.value,
      'onUpdate:modelValue': (next: string) => { updates.push(next); value.value = next },
    }),
  })
  app.mount(container); await nextTick()
  const cells = [...container.querySelectorAll('input')]
  return { cells, updates, app, text: () => cells.map(cell => cell.value).join('') }
}

function paste(target: HTMLElement, text: string) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
  target.dispatchEvent(event)
}

it('keeps a read-only code unchanged on paste and Backspace', async () => {
  const { cells, updates, app, text } = await mount({ readOnly: true })
  paste(cells[0]!, '999999')
  cells[4]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  await nextTick()
  expect(text()).toBe('1234')
  expect(updates).toEqual([])
  app.unmount()
})

it('ignores pasted text without digits instead of clearing the code', async () => {
  const { cells, updates, app, text } = await mount({})
  paste(cells[0]!, 'not a code'); await nextTick()
  expect(text()).toBe('1234')
  paste(cells[0]!, '98-76-54'); await nextTick()
  expect(text()).toBe('987654')
  expect(updates).toEqual(['987654'])
  app.unmount()
})

it('preserves later digit positions when clearing a middle cell', async () => {
  const { cells, app } = await mount({})
  cells[1]!.value = ''
  cells[1]!.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(cells.map(cell => cell.value)).toEqual(['1', '', '3', '4', '', ''])

  cells[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  await nextTick()
  expect(cells.map(cell => cell.value)).toEqual(['1', '', '', '4', '', ''])
  app.unmount()
})

it('distributes multi-digit autofill across cells and submits via FormData when named', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const value = ref('')
  const app = createApp({
    render: () => h('form', [
      h(InputOTP, {
        name: 'code',
        length: 6,
        modelValue: value.value,
        'onUpdate:modelValue': (next: string) => { value.value = next },
      }),
    ]),
  })
  app.mount(container)
  await nextTick()

  const cells = [...container.querySelectorAll<HTMLInputElement>('input.input-otp-cell')]
  expect(cells[0]!.autocomplete).toBe('one-time-code')
  expect(cells[0]!.maxLength).toBe(6)
  expect(cells.slice(1).every(cell => cell.maxLength === 1 && cell.autocomplete === 'off')).toBe(true)

  cells[0]!.value = '654321'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()

  expect(cells.map(cell => cell.value)).toEqual(['6', '5', '4', '3', '2', '1'])
  expect(value.value).toBe('654321')
  expect(new FormData(container.querySelector('form')!).get('code')).toBe('654321')

  // Non-digit appended in cell 0 is rejected without leaving multi-char text in cell 0.
  cells[0]!.value = '6a'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(cells.map(cell => cell.value)).toEqual(['6', '5', '4', '3', '2', '1'])
  expect(value.value).toBe('654321')
  app.unmount()
})

it('emits complete once when all digits are entered and again only after the code changes', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const value = ref('123')
  const completed: string[] = []
  const app = createApp({
    render: () => h(InputOTP, {
      length: 4,
      modelValue: value.value,
      'onUpdate:modelValue': (next: string) => { value.value = next },
      onComplete: (code: string) => { completed.push(code) },
    }),
  })
  app.mount(container)
  await nextTick()

  const cells = [...container.querySelectorAll<HTMLInputElement>('input.input-otp-cell')]
  cells[3]!.value = '4'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(completed).toEqual(['1234'])

  // Pasting the same complete code must not emit a duplicate complete event.
  paste(cells[0]!, '1234')
  await nextTick()
  expect(completed).toEqual(['1234'])

  // Deleting a digit and entering a new final digit emits complete again.
  cells[3]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  await nextTick()
  cells[3]!.value = '9'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(completed).toEqual(['1234', '1239'])

  app.unmount()
})
