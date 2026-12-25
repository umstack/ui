import { flushSync, mount, tick, unmount } from 'svelte'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
} from '../../core/test-support/app-frame-contracts.js'
import Harness from './AppFrameBundleHarness.svelte'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSync(); await tick() } }

appFrameContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'app-frame', appFrameInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateAppFrame(next); await flush() }, flush, destroy: () => unmount(app) }
})

bottomNavContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'bottom-nav', bottomNavInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateBottomNav(next); await flush() }, flush, destroy: () => unmount(app) }
})

pageHeaderContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'page-header', pageHeaderInitial: initial } })
  await flush()
  return { container, update: async next => { app.updatePageHeader(next); await flush() }, flush, destroy: () => unmount(app) }
})
