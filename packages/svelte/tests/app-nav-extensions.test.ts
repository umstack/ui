import { flushSync, mount, tick, unmount } from 'svelte'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
} from '../../core/test-support/app-nav-extensions-contract.js'
import Harness from './AppNavExtensionsHarness.svelte'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSync(); await tick() } }

sidebarNavCollapseContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'sidebar', sidebarInitial: initial } })
  await flush()
  return {
    container,
    update: async next => { app.updateSidebar(next); await flush() },
    flush,
    destroy: () => unmount(app),
  }
})

breadcrumbsCollapseContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'breadcrumbs', breadcrumbsInitial: initial } })
  await flush()
  return {
    container,
    update: async next => { app.updateBreadcrumbs(next); await flush() },
    flush,
    destroy: () => unmount(app),
  }
})
