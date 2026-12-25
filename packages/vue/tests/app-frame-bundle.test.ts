import { createApp, h, nextTick, shallowReactive } from 'vue'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
  type AppFrameContractProps,
  type BottomNavContractProps,
  type PageHeaderContractProps,
} from '../../core/test-support/app-frame-contracts.js'
import { AppFrame } from '../src/app-frame.js'
import { BottomNav } from '../src/bottom-nav.js'
import { PageHeader } from '../src/page-header.js'

const flush = async () => { for (let i = 0; i < 4; i++) await nextTick() }

appFrameContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<AppFrameContractProps>({ ...initial })
  const app = createApp({
    render: () => h(AppFrame, { ...state }, {
      header: () => h('span', 'Portal'),
      sidebar: () => h('nav', [h('a', { class: 'nav-link', href: '/courses' }, [h('span', { class: 'nav-link-label' }, 'Courses')])]),
      default: () => h('p', 'Main content'),
    }),
  })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})

bottomNavContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<BottomNavContractProps>({ ...initial })
  const app = createApp({ render: () => h(BottomNav, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})

pageHeaderContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<PageHeaderContractProps>({ ...initial })
  const app = createApp({ render: () => h(PageHeader, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})
