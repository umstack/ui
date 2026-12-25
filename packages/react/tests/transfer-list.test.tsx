import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import { TransferList } from '../src/transfer-list.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

transferListContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><TransferList {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders the lists on the server and calls the latest callback', async () => {
  const items = [{ value: 'anna', label: 'Anna' }, { value: 'emil', label: 'Emil' }]
  const html = renderToString(<TransferList items={items} defaultValue={['emil']} />)
  expect(html.indexOf('>Anna')).toBeLessThan(html.indexOf('data-side="chosen"'))
  expect(html.indexOf('>Emil')).toBeGreaterThan(html.indexOf('data-side="chosen"'))

  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const first = vi.fn()
  const latest = vi.fn()
  try {
    await runAct(async () => { root.render(<TransferList items={items} onValueChange={first} />) })
    await runAct(async () => { root.render(<TransferList items={items} onValueChange={latest} />) })
    await runAct(async () => { host.querySelector<HTMLElement>('[role="option"]')!.click() })
    await runAct(async () => { host.querySelector<HTMLElement>('[data-transfer-action="add"]')!.click() })
    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledExactlyOnceWith(['anna'])
  } finally {
    await runAct(async () => { root.unmount() })
    host.remove()
  }
})
