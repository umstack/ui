import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { naturalDateInputContract } from '../../core/test-support/natural-date-input-contract.js'
import { NaturalDateInput } from '../src/natural-date-input.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

naturalDateInputContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><NaturalDateInput {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders its initial ISO value on the server', () => {
  const html = renderToString(
    <NaturalDateInput label="Deadline" name="due" locale="en-US" defaultValue="2026-01-15" />,
  )
  expect(html).toContain('name="due" value="2026-01-15"')
  expect(html).toContain('2026')
})
