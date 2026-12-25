import { flushSync, mount, tick, unmount } from 'svelte'
import { repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import Harness from './RepeatableRowsHarness.svelte'

repeatableRowsContract('Svelte', (host, initial) => {
  const app = mount(Harness, { target: host, props: { initial } })
  const flush = async () => {
    flushSync()
    await tick()
    flushSync()
  }
  return {
    update: async next => {
      app.update(next)
      await flush()
    },
    flush,
    destroy: () => unmount(app),
  }
})
