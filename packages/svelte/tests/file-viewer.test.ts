import { flushSync, mount, tick, unmount } from 'svelte'
import { fileViewerContract } from '../../core/test-support/file-viewer-contract.js'
import Harness from './FileViewerHarness.svelte'

fileViewerContract('Svelte', (host, initial) => {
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
