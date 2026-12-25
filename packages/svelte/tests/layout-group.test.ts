import { flushSync, mount, tick, unmount } from 'svelte'
import { writable } from 'svelte/store'
import { LAYOUT_GROUP_PROPS, layoutGroupContract } from '../../core/test-support/layout-group-contract.js'
import Harness from './LayoutGroupHarness.svelte'

layoutGroupContract('Svelte', (host, callbacks) => {
  const values = writable(LAYOUT_GROUP_PROPS)
  const app = mount(Harness, { target: host, props: { ...callbacks, values } })
  const flush = async () => {
    flushSync()
    await tick()
  }
  return {
    update: next => { values.update(current => ({ ...current, ...next })) },
    flush,
    destroy: () => unmount(app),
  }
})
