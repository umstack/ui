import { flushSync, mount, tick, unmount } from 'svelte'
import { commandPaletteContract } from '../../core/test-support/command-palette-contract.js'
import Harness from './CommandPaletteHarness.svelte'

commandPaletteContract('Svelte', (host, initial) => {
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
