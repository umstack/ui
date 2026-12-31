import { flushSync, mount, tick, unmount } from 'svelte'
import {
  navigationProgressContract,
  tableOfContentsContract,
} from '../../core/test-support/toc-nav-progress-contracts.js'
import Harness from './TocNavProgressHarness.svelte'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSync(); await tick() } }

tableOfContentsContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'toc', tocInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateToc(next); await flush() }, flush, destroy: () => unmount(app) }
})

navigationProgressContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'progress', progressInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateProgress(next); await flush() }, flush, destroy: () => unmount(app) }
})
