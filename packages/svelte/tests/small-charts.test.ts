import { flushSync, mount, unmount } from 'svelte'
import { smallChartContract } from '../../core/test-support/small-chart-contract.js'
import Harness from './SmallChartHarness.svelte'

smallChartContract('Svelte', (initial, container) => {
  const app = mount(Harness, { target: container, props: { initial } })
  flushSync()
  return {
    container,
    update: next => { app.update(next); flushSync() },
    flush: () => flushSync(),
    destroy: () => unmount(app),
  }
})
