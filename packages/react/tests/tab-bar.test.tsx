import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { sampleTabBarItems, tabBarContract, type TabBarContractProps } from '../../core/test-support/tab-bar-contract.js'
import { TabBar } from '../src/tab-bar.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(async () => { await fn() }) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

tabBarContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<TabBarContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <TabBar {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return {
    container,
    update: next => runAct(() => setProps(next)),
    flush: () => runAct(() => {}),
    destroy: () => runAct(() => { root.unmount() }),
  }
})

it('renders TabBar with overflow menu on the server', () => {
  const html = renderToString(<TabBar items={sampleTabBarItems} defaultValue="overview" maxVisible={2} closable addable />)
  expect(html).toContain('role="tablist"')
  expect(html).toContain('More (3)')
})
