import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../register.js'

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
afterEach(() => { document.body.replaceChildren(); vi.useRealTimers() })

function mountForm(markup: string) {
  const form = document.createElement('form')
  form.innerHTML = markup
  document.body.append(form)
  const element = form.querySelector('um-input-otp')!
  const type = (index: number, digit: string) => {
    const cell = element.querySelectorAll<HTMLInputElement>('.input-otp-cell')[index]!
    cell.value = digit
    cell.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return { form, element, type, code: () => new FormData(form).get('code') }
}

describe('um-input-otp in a form', () => {
  it('follows a name that is added, changed, and removed later', () => {
    const { form, element } = mountForm('<um-input-otp length="4" value="12"></um-input-otp>')
    expect([...new FormData(form)]).toEqual([])
    element.setAttribute('name', 'code')
    expect([...new FormData(form)]).toEqual([['code', '12']])
    element.setAttribute('name', 'pin')
    expect([...new FormData(form)]).toEqual([['pin', '12']])
    element.removeAttribute('name')
    expect([...new FormData(form)]).toEqual([])
  })

  it('keeps the submitted code in step with a new value and a new length', () => {
    const { element, code } = mountForm('<um-input-otp name="code" length="6" value="123456"></um-input-otp>')
    element.setAttribute('length', '4')
    expect(code()).toBe('1234')
    element.setAttribute('value', '98')
    expect(code()).toBe('98')
  })

  it('reports no change on reset, and can complete the same code again', () => {
    const { form, element, type, code } = mountForm('<um-input-otp name="code" length="2"></um-input-otp>')
    const events: string[] = []
    for (const name of ['um-change', 'um-complete']) element.addEventListener(name, event => events.push(`${name} ${(event as CustomEvent<{ value: string }>).detail.value}`))
    type(0, '1')
    type(1, '2')
    events.length = 0

    form.reset()
    vi.runAllTimers()
    expect(code()).toBe('')
    expect(events).toEqual([])

    type(0, '1')
    type(1, '2')
    expect(events).toEqual(['um-change 1', 'um-change 12', 'um-complete 12'])
  })

  it('ignores a cancelled reset, and a reset of a form it has left', () => {
    const { form, element, type, code } = mountForm('<um-input-otp name="code" length="4"></um-input-otp>')
    const cancel = (event: Event) => event.preventDefault()
    form.addEventListener('reset', cancel)
    type(0, '7')
    form.reset()
    vi.runAllTimers()
    expect(code()).toBe('7')

    form.removeEventListener('reset', cancel)
    form.reset()
    document.body.append(element)
    vi.runAllTimers()
    expect([...element.querySelectorAll<HTMLInputElement>('.input-otp-cell')].map(cell => cell.value)[0]).toBe('7')
  })
})
