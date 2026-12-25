import { flushSync, mount, tick, unmount } from 'svelte'
import { stateHooksContract } from '../../core/test-support/state-hooks-contract.js'
import StateHooksHarness from './StateHooksHarness.svelte'

stateHooksContract('Svelte', (host, env) => {
  const app = mount(StateHooksHarness, { target: host, props: { env } })
  const flush = async () => {
    flushSync()
    await tick()
  }
  return {
    flush,
    destroy: () => unmount(app),
  }
})
