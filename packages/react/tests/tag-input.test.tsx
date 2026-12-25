import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { tagInputContract } from '../../core/test-support/tag-input-contract.js'
import { TagInput } from '../src/tag-input.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

tagInputContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><TagInput {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders tags on the server', () => {
  const html = renderToString(<TagInput label="Emails" name="emails" defaultValue={['anna@edu.ua', 'bohdan@edu.ua']} />)
  expect(html).toContain('anna@edu.ua')
  expect(html).toContain('bohdan@edu.ua')
})
