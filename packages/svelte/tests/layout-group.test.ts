import { flushSync, mount, tick, unmount } from 'svelte'
import { layoutGroupContract } from '../../core/test-support/layout-group-contract.js'
import Harness from './LayoutGroupHarness.svelte'

layoutGroupContract('Svelte', (host, callbacks) => {
  const app = mount(Harness, { target: host, props: callbacks })
  const flush = async () => {
    flushSync()
    await tick()
  }
  return {
    flush,
    destroy: () => unmount(app),
  }
})
