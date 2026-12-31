import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { cascadingSelectContract } from '../../core/test-support/cascading-select-contract.js'
import { CascadingSelect } from '../src/cascading-select.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

cascadingSelectContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><CascadingSelect {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders levels on the server', () => {
  const html = renderToString(
    <CascadingSelect
      label="Academic unit"
      levels={[
        { id: 'faculty', label: 'Faculty', options: [{ value: 'science', label: 'Science' }] },
        { id: 'department', label: 'Department' },
      ]}
    />,
  )
  expect(html).toContain('Faculty')
  expect(html).toContain('Department')
})
