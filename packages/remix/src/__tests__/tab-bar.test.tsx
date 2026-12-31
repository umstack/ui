import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { tabBarContract, type TabBarContractProps } from '../../../core/test-support/tab-bar-contract.js'
import { TabBar } from '../tab-bar.js'

tabBarContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<TabBarContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <TabBar {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})
