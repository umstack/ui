import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it } from 'vitest'
import { UmInputOtp } from '../dist/input-otp.js'
import { resetForm } from '../../core/test-support/reset-form.js'

const cleanups: Array<() => void> = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  document.body.replaceChildren()
})

async function mount(readOnly: boolean) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(UmInputOtp, { environmentInjector: app.injector, hostElement: host })
  ref.setInput('length', 6)
  ref.setInput('readOnly', readOnly)
  ref.setInput('value', '1234')
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  const changes: string[] = []
  ref.instance.valueChange.subscribe(value => changes.push(value))
  app.tick()
  const cells = [...host.querySelectorAll('input')]
  return { app, cells, changes, text: () => cells.map(cell => cell.value).join('') }
}

function paste(target: HTMLElement, text: string) {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } })
  target.dispatchEvent(event)
}

it('keeps a read-only code unchanged on paste and Backspace', async () => {
  const { app, cells, changes, text } = await mount(true)
  paste(cells[0]!, '999999')
  cells[4]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }))
  app.tick()
  expect(text()).toBe('1234')
  expect(changes).toEqual([])
})

it('ignores pasted text without digits instead of clearing the code', async () => {
  const { app, cells, changes, text } = await mount(false)
  paste(cells[0]!, 'not a code'); app.tick()
  expect(text()).toBe('1234')
  paste(cells[0]!, '98-76-54'); app.tick()
  expect(text()).toBe('987654')
  expect(changes).toEqual(['987654'])
})

it('preserves positional cells, submits hidden name value, and emits complete once per completed code', async () => {
  const completed: string[] = []
  class Host {
    onComplete(code: string) {
      completed.push(code)
    }
  }
  Component({
    standalone: true,
    imports: [UmInputOtp],
    template: `<form><um-input-otp name="otp" [length]="4" (complete)="onComplete($event)" /></form>`,
  })(Host)

  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  app.tick()

  const form = host.querySelector('form')!
  const cells = [...host.querySelectorAll<HTMLInputElement>('.input-otp-cell')]

  cells[2]!.value = '7'
  cells[2]!.dispatchEvent(new Event('input', { bubbles: true }))
  app.tick()
  expect(cells.map(c => c.value)).toEqual(['', '', '7', ''])

  cells[0]!.value = '1'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  cells[1]!.value = '2'
  cells[1]!.dispatchEvent(new Event('input', { bubbles: true }))
  cells[3]!.value = '9'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  app.tick()

  expect(new FormData(form).get('otp')).toBe('1279')
  expect(completed).toEqual(['1279'])

  cells[3]!.value = '9'
  cells[3]!.dispatchEvent(new Event('input', { bubbles: true }))
  app.tick()
  expect(completed).toEqual(['1279'])
})

it('shows the starting code again after a form reset, even when it was not edited', async () => {
  class Host {}
  Component({
    standalone: true,
    imports: [UmInputOtp],
    template: `<form><um-input-otp name="code" [length]="4" value="1234" /></form>`,
  })(Host)
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  app.tick()

  const form = host.querySelector('form')!
  const cells = [...form.querySelectorAll<HTMLInputElement>('.input-otp-cell')]
  await resetForm(form)
  app.tick()
  expect(cells.map(cell => cell.value).join('')).toBe('1234')
  expect(new FormData(form).get('code')).toBe('1234')
})

it('accepts full code length on the first cell for one-time-code autofill and rejects non-digits', async () => {
  const changes: string[] = []
  const completed: string[] = []
  class Host {
    onChange(code: string) { changes.push(code) }
    onComplete(code: string) { completed.push(code) }
  }
  Component({
    standalone: true,
    imports: [UmInputOtp],
    template: `<form><um-input-otp name="otp" [length]="6" (valueChange)="onChange($event)" (complete)="onComplete($event)" /></form>`,
  })(Host)

  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  app.tick()

  const form = host.querySelector('form')!
  const cells = [...host.querySelectorAll<HTMLInputElement>('.input-otp-cell')]
  expect(cells[0]!.autocomplete).toBe('one-time-code')
  expect(cells[0]!.maxLength).toBe(6)
  expect(cells.slice(1).every(cell => cell.maxLength === 1 && cell.autocomplete === 'off')).toBe(true)

  cells[0]!.value = '123456'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  app.tick()
  expect(cells.map(c => c.value)).toEqual(['1', '2', '3', '4', '5', '6'])
  expect(changes).toEqual(['123456'])
  expect(completed).toEqual(['123456'])
  expect(new FormData(form).get('otp')).toBe('123456')

  // Non-digit input in cell 0 is rejected without leaving extra characters.
  cells[0]!.value = '1a'
  cells[0]!.dispatchEvent(new Event('input', { bubbles: true }))
  app.tick()
  expect(cells.map(c => c.value)).toEqual(['1', '2', '3', '4', '5', '6'])
  expect(changes).toEqual(['123456'])
})
