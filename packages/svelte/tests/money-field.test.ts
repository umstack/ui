import { flushSync, mount, tick, unmount } from 'svelte'
import { moneyFieldContract } from '../../core/test-support/money-field-contract.js'
import Harness from './MoneyFieldHarness.svelte'

moneyFieldContract('Svelte', (host, initial) => {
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
