import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  navigationProgressContract,
  sampleTocItems,
  tableOfContentsContract,
  type NavProgressContractProps,
  type TocContractProps,
} from '../../core/test-support/toc-nav-progress-contracts.js'
import { NavigationProgress } from '../src/navigation-progress.js'
import { TableOfContents } from '../src/table-of-contents.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(async () => { await fn() }) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

tableOfContentsContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<TocContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <TableOfContents {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return { container, update: next => runAct(() => setProps(next)), flush: () => runAct(() => {}), destroy: () => runAct(() => { root.unmount() }) }
})

navigationProgressContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<NavProgressContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <NavigationProgress {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return { container, update: next => runAct(() => setProps(next)), flush: () => runAct(() => {}), destroy: () => runAct(() => { root.unmount() }) }
})

it('renders TableOfContents and NavigationProgress on the server', () => {
  const html = renderToString(
    <>
      <TableOfContents items={sampleTocItems} defaultActiveId="overview" title="Contents" />
      <NavigationProgress useNavigationApi={false} value={50} position="static" />
    </>,
  )
  expect(html).toContain('href="#overview"')
  expect(html).toContain('aria-current="location"')
  expect(html).toContain('aria-valuenow="50"')
})
