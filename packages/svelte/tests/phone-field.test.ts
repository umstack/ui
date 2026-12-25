import { flushSync, mount, tick, unmount } from 'svelte'
import { phoneFieldContract } from '../../core/test-support/phone-field-contract.js'
import Harness from './PhoneFieldHarness.svelte'

phoneFieldContract('Svelte', (host, initial) => {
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
