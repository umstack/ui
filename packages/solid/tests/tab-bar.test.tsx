import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import { tabBarContract, type TabBarContractProps } from '../../core/test-support/tab-bar-contract.js'
import { TabBar } from '../src/tab-bar.js'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSolid(); await Promise.resolve() } }

tabBarContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<TabBarContractProps>({ ...initial })
  const destroy = render(() => <TabBar {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
