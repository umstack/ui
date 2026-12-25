import { flushSync, mount, tick, unmount } from 'svelte'
import { dialogCommandContract } from '../../core/test-support/dialog-command-contract.js'
import DialogCommandHarness from './DialogCommandHarness.svelte'

dialogCommandContract('Svelte', options => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(DialogCommandHarness, { target: container, props: options })
  return {
    container,
    isOpen: () => app.isOpen(),
    flush: async () => {
      flushSync()
      await tick()
    },
    destroy: () => unmount(app),
  }
})
