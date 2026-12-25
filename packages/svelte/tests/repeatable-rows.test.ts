import { flushSync, mount, tick, unmount } from 'svelte'
import { repeatableRowContentContract, repeatableRowsContract, type RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'
import Harness from './RepeatableRowsHarness.svelte'

const start = (ownContent: boolean) => (host: HTMLElement, initial: RepeatableRowsContractProps) => {
  const app = mount(Harness, { target: host, props: { initial, ownContent } })
  const flush = async () => {
    flushSync()
    await tick()
    flushSync()
  }
  return {
    update: async (next: RepeatableRowsContractProps) => {
      app.update(next)
      await flush()
    },
    flush,
    destroy: () => unmount(app),
  }
}

repeatableRowsContract('Svelte', start(false))
repeatableRowContentContract('Svelte', start(true))
