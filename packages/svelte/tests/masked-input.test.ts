import { flushSync, mount, tick, unmount } from 'svelte'
import { maskedInputContract } from '../../core/test-support/masked-input-contract.js'
import Harness from './MaskedInputHarness.svelte'

maskedInputContract('Svelte', (host, initial) => {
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
