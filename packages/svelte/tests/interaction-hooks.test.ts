import { flushSync, mount, tick, unmount } from 'svelte'
import { interactionHooksContract } from '../../core/test-support/interaction-hooks-contract.js'
import Harness from './InteractionHooksHarness.svelte'

interactionHooksContract('Svelte', (host) => {
  const app = mount(Harness, { target: host })
  const flush = async () => {
    flushSync()
    await tick()
    await Promise.resolve()
    flushSync()
    await tick()
  }
  return {
    flush,
    destroy: () => unmount(app),
  }
})
