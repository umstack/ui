import { flushSync, mount, tick, unmount } from 'svelte'
import { editableTextContract } from '../../core/test-support/editable-text-contract.js'
import Harness from './EditableTextHarness.svelte'

editableTextContract('Svelte', async (initial, parent = document.body) => {
  const container = document.createElement('div')
  parent.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  const flush = async () => { flushSync(); await tick(); flushSync() }
  return {
    container,
    flush,
    destroy: () => unmount(app),
    async update(next) { app.update(next); await flush() },
  }
})
