import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { repeatableRowContentContract, repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import { repeatableControl } from '@umstack/core'
import { RepeatableRows, type RepeatableRowsProps, type RepeatableRowView } from '../src/repeatable-rows.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

const mount = (extra: Partial<RepeatableRowsProps> = {}) => async (host: HTMLElement, initial: RepeatableRowsProps) => {
  const root = createRoot(host)
  const update = (props: RepeatableRowsProps) => runAct(async () => {
    root.render(<StrictMode><form><RepeatableRows {...props} {...extra} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
}

const renderRow = (row: RepeatableRowView) => (
  <>
    <textarea {...repeatableControl(row, 'bio')} aria-label="Biography" />
    <input type="checkbox" value="yes" {...repeatableControl(row, 'lead')} aria-label="Leads the team" />
    <output>{row.values.bio}</output>
  </>
)

repeatableRowsContract('React', mount())
repeatableRowContentContract('React', mount({ renderRow }))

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
