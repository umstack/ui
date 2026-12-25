import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { phoneFieldContract } from '../../core/test-support/phone-field-contract.js'
import { PhoneField } from '../src/phone-field.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

phoneFieldContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><PhoneField {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders its value on the server and calls the latest callback', async () => {
  const html = renderToString(<PhoneField label="Mobile" name="phone" defaultValue="+380671234567" />)
  expect(html).toContain('name="phone" value="+380671234567"')
  expect(html).toContain('aria-label="Country: Ukraine, UA +380"')

  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const first = vi.fn()
  const latest = vi.fn()
  try {
    await runAct(async () => { root.render(<PhoneField defaultCountry="UA" onValueChange={first} />) })
    await runAct(async () => { root.render(<PhoneField defaultCountry="UA" onValueChange={latest} />) })
    const input = host.querySelector<HTMLInputElement>('.phone-field-input')!
    await runAct(async () => {
      input.value = '67'
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    })
    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledExactlyOnceWith('+38067')
  } finally {
    await runAct(async () => { root.unmount() })
    host.remove()
  }
})
