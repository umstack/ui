import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows } from '../src/repeatable-rows.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

repeatableRowsContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><RepeatableRows {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders indexed field names on the server', () => {
  const html = renderToString(
    <RepeatableRows
      name="members"
      label="Team"
      fields={[{ name: 'name', label: 'Name' }]}
      defaultValue={[{ name: 'Olena' }]}
    />,
  )
  expect(html).toContain('name="members[0].name"')
  expect(html).toContain('value="Olena"')
})
