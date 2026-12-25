import { flushSync, mount, tick, unmount } from 'svelte'
import { colorPickerContract } from '../../core/test-support/color-picker-contract.js'
import Harness from './ColorPickerHarness.svelte'

colorPickerContract('Svelte', (host, initial) => {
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
