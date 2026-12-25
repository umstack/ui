import { createApp, h, nextTick, shallowReactive } from 'vue'
import {
  navigationProgressContract,
  tableOfContentsContract,
  type NavProgressContractProps,
  type TocContractProps,
} from '../../core/test-support/toc-nav-progress-contracts.js'
import { NavigationProgress } from '../src/navigation-progress.js'
import { TableOfContents } from '../src/table-of-contents.js'

const flush = async () => { for (let i = 0; i < 4; i++) await nextTick() }

tableOfContentsContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<TocContractProps>({ ...initial })
  const app = createApp({ render: () => h(TableOfContents, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})

navigationProgressContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<NavProgressContractProps>({ ...initial })
  const app = createApp({ render: () => h(NavigationProgress, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})
