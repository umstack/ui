import { flushSync, mount, unmount } from 'svelte'
import { chartShapesContract } from '../../core/test-support/chart-shapes-contract.js'
import Harness from './ChartShapeHarness.svelte'

chartShapesContract('Svelte', (initial, container) => {
  const app = mount(Harness, { target: container, props: { initial } })
  flushSync()
  return {
    container,
    update: next => { app.update(next); flushSync() },
    flush: () => flushSync(),
    destroy: () => unmount(app),
  }
})
