import { flushSync, mount, tick, unmount } from 'svelte'
import { textEditorContract } from '../../core/test-support/text-editor-contract.js'
import Harness from './TextEditorHarness.svelte'

textEditorContract('Svelte', (host, initial) => {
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
