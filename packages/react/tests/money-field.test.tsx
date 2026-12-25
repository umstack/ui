import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { moneyFieldContract } from '../../core/test-support/money-field-contract.js'
import { MoneyField } from '../src/money-field.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

moneyFieldContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><MoneyField {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders its value on the server and calls the latest callbacks', async () => {
  const html = renderToString(<MoneyField label="Price" name="price" locale="uk-UA" currency="UAH" defaultValue="1234.5" />)
  expect(html).toContain('name="price" value="1234.50"')
  expect(html.replace(/[\u00a0\u202f]/g, ' ')).toContain('value="1 234,50"')

  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const first = vi.fn()
  const latest = vi.fn()
  try {
    await runAct(async () => { root.render(<MoneyField onValueChange={first} />) })
    await runAct(async () => { root.render(<MoneyField onValueChange={latest} />) })
    await runAct(async () => { host.querySelector<HTMLButtonElement>('.number-input-stepper')!.click() })
    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledExactlyOnceWith('1.00')
  } finally {
    await runAct(async () => { root.unmount() })
    host.remove()
  }
})
