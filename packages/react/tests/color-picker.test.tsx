import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { colorPickerContract } from '../../core/test-support/color-picker-contract.js'
import { ColorPicker } from '../src/color-picker.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

colorPickerContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><ColorPicker {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders its value on the server and calls the latest callback', async () => {
  const html = renderToString(<ColorPicker label="Accent" name="accent" defaultValue="#006fee" />)
  expect(html).toContain('name="accent" value="#006fee"')
  expect(html).toContain('--color-picker-value:#006fee')

  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const first = vi.fn()
  const latest = vi.fn()
  try {
    await runAct(async () => { root.render(<ColorPicker onValueChange={first} />) })
    await runAct(async () => { root.render(<ColorPicker swatches={['red']} onValueChange={latest} />) })
    await runAct(async () => { host.querySelector<HTMLButtonElement>('.color-picker-swatch')!.click() })
    expect(first).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledExactlyOnceWith('#ff0000')
  } finally {
    await runAct(async () => { root.unmount() })
    host.remove()
  }
})
