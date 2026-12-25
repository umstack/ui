import { flushSync, mount, unmount } from 'svelte'
import { chartBarsContract } from '../../core/test-support/chart-bars-contract.js'
import Harness from './ChartBarsHarness.svelte'

chartBarsContract('Svelte', (initial, container) => {
  const app = mount(Harness, { target: container, props: { initial } })
  flushSync()
  return {
    container,
    update: next => { app.update(next); flushSync() },
    flush: () => flushSync(),
    destroy: () => unmount(app),
  }
})
