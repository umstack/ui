import { flushSync, mount, tick, unmount } from 'svelte'
import { naturalDateInputContract } from '../../core/test-support/natural-date-input-contract.js'
import Harness from './NaturalDateInputHarness.svelte'

naturalDateInputContract('Svelte', (host, initial) => {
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
