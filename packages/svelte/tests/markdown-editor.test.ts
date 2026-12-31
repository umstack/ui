import { flushSync, mount, tick, unmount } from 'svelte'
import { markdownEditorContract } from '../../core/test-support/markdown-editor-contract.js'
import Harness from './MarkdownEditorHarness.svelte'

markdownEditorContract('Svelte', (host, initial) => {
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
