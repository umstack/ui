import { flushSync, mount, tick, unmount } from 'svelte'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import Harness from './TransferListHarness.svelte'

transferListContract('Svelte', (host, initial) => {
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
