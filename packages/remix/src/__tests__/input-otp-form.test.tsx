import { createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InputOTP } from '../input-otp.js'

let root: ReturnType<typeof createRoot>
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
afterEach(() => { root.dispose(); document.body.replaceChildren(); vi.useRealTimers() })

function mountForm(node: RemixNode) {
  const form = document.createElement('form')
  document.body.append(form)
  root = createRoot(form)
  root.render(node)
  root.flush()
  return { form, cells: () => [...form.querySelectorAll<HTMLInputElement>('.input-otp-cell')] }
}

function enter(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  root.flush()
}

function reset(form: HTMLFormElement) {
  form.reset()
  vi.runAllTimers()
  root.flush()
}

describe('InputOTP in a form', () => {
  it('submits the whole code under one name and restores the default code on reset', () => {
    const { form, cells } = mountForm(<InputOTP name="code" defaultValue="12" length={4} />)
    expect([...new FormData(form)]).toEqual([['code', '12']])

    enter(cells()[2]!, '3')
    expect([...new FormData(form)]).toEqual([['code', '123']])

    reset(form)
    expect([...new FormData(form)]).toEqual([['code', '12']])
    expect(cells().map(cell => cell.value)).toEqual(['1', '2', '', ''])
  })

  it('keeps the code of a controlled owner and ignores a cancelled reset', () => {
    const { form, cells } = mountForm(<InputOTP name="code" value="99" length={4} />)
    reset(form)
    expect(new FormData(form).get('code')).toBe('99')
    expect(cells().map(cell => cell.value)).toEqual(['9', '9', '', ''])
    root.dispose()

    const second = mountForm(<InputOTP name="code" length={4} />)
    second.form.addEventListener('reset', event => event.preventDefault())
    enter(second.cells()[0]!, '7')
    reset(second.form)
    expect(new FormData(second.form).get('code')).toBe('7')
  })

  it('sends nothing without a name or while disabled', () => {
    const { form } = mountForm(<><InputOTP defaultValue="12" /><InputOTP name="code" defaultValue="12" disabled /></>)
    expect([...new FormData(form)]).toEqual([])
  })
})
