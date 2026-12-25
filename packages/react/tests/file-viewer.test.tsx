import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { fileViewerContract } from '../../core/test-support/file-viewer-contract.js'
import { FileViewer } from '../src/file-viewer.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

fileViewerContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><FileViewer {...props} /></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders the name, link, and loading state on the server', () => {
  const html = renderToString(<FileViewer files={['/files/plan.pdf', '/b.txt']} />)
  expect(html).toContain('data-status="loading"')
  expect(html).toContain('href="/files/plan.pdf" download="plan.pdf"')
  expect(html).toContain('1 of 2')
})
