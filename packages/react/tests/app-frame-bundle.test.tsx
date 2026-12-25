import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
  sampleBottomNavItems,
  sampleHeaderBreadcrumbs,
  sampleHeaderTabs,
  type AppFrameContractProps,
  type BottomNavContractProps,
  type PageHeaderContractProps,
} from '../../core/test-support/app-frame-contracts.js'
import { AppFrame } from '../src/app-frame.js'
import { BottomNav } from '../src/bottom-nav.js'
import { PageHeader } from '../src/page-header.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(async () => { await fn() }) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

appFrameContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<AppFrameContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return (
      <AppFrame
        {...props}
        header={<span>Portal</span>}
        sidebar={<nav><a className="nav-link" href="/courses"><span className="nav-link-label">Courses</span></a></nav>}
      >
        <p>Main content</p>
      </AppFrame>
    )
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return {
    container,
    update: next => runAct(() => setProps(next)),
    flush: () => runAct(() => {}),
    destroy: () => runAct(() => { root.unmount() }),
  }
})

bottomNavContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<BottomNavContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <BottomNav {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return {
    container,
    update: next => runAct(() => setProps(next)),
    flush: () => runAct(() => {}),
    destroy: () => runAct(() => { root.unmount() }),
  }
})

pageHeaderContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<PageHeaderContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <PageHeader {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return {
    container,
    update: next => runAct(() => setProps(next)),
    flush: () => runAct(() => {}),
    destroy: () => runAct(() => { root.unmount() }),
  }
})

it('renders AppFrame, BottomNav, and PageHeader cleanly on the server', () => {
  const html = renderToString(
    <AppFrame header={<span>Header</span>} sidebar={<a href="/courses">Courses</a>} bottomNav={<BottomNav items={sampleBottomNavItems} defaultValue="home" />}>
      <PageHeader title="Algorithms" breadcrumbs={sampleHeaderBreadcrumbs} tabs={sampleHeaderTabs} defaultActiveTab="overview" />
    </AppFrame>,
  )
  expect(html).toContain('href="#um-app-main"')
  expect(html).toContain('aria-current="page"')
  expect(html).toContain('Algorithms')
})
