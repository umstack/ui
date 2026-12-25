import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { codeFieldContract } from '../../core/test-support/code-field-contract.js'
import { CodeField } from '../src/code-field.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

codeFieldContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><CodeField {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders CodeField with line numbers and diagnostics on the server', () => {
  const html = renderToString(
    <CodeField label="Config" name="cfg" language="json" defaultValue={'{\n  "a": 1\n}'} diagnostics={[{ line: 2, message: 'Bad key' }]} />,
  )
  expect(html).toContain('name="cfg"')
  expect(html).toContain('Bad key')
})
