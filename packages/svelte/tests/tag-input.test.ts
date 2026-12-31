import { flushSync, mount, tick, unmount } from 'svelte'
import { tagInputContract } from '../../core/test-support/tag-input-contract.js'
import Harness from './TagInputHarness.svelte'

tagInputContract('Svelte', (host, initial) => {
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
