import { flushSync, mount, tick, unmount } from 'svelte'
import { codeFieldContract } from '../../core/test-support/code-field-contract.js'
import Harness from './CodeFieldHarness.svelte'

codeFieldContract('Svelte', (host, initial) => {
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
