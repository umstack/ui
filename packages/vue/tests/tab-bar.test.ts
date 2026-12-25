import { createApp, h, nextTick, shallowReactive } from 'vue'
import { tabBarContract, type TabBarContractProps } from '../../core/test-support/tab-bar-contract.js'
import { TabBar } from '../src/tab-bar.js'

const flush = async () => { for (let i = 0; i < 4; i++) await nextTick() }

tabBarContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<TabBarContractProps>({ ...initial })
  const app = createApp({ render: () => h(TabBar, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})
