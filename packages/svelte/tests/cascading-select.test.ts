import { flushSync, mount, tick, unmount } from 'svelte'
import { cascadingSelectContract } from '../../core/test-support/cascading-select-contract.js'
import Harness from './CascadingSelectHarness.svelte'

cascadingSelectContract('Svelte', (host, initial) => {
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
