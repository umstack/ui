import { flushSync, mount, tick, unmount } from 'svelte'
import { signaturePadContract } from '../../core/test-support/signature-pad-contract.js'
import Harness from './SignaturePadHarness.svelte'

signaturePadContract('Svelte', (host, initial) => {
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
