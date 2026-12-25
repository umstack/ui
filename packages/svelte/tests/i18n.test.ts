import { flushSync, mount, tick, unmount } from 'svelte'
import { i18nContract } from '../../core/test-support/i18n-contract.js'
import I18nHarness from './I18nHarness.svelte'

i18nContract('Svelte', (host, initial) => {
  const app = mount(I18nHarness, { target: host, props: { initial } })
  const flush = async () => {
    flushSync()
    await tick()
  }
  return {
    async update(next) {
      app.update(next)
      await flush()
    },
    flush,
    destroy: () => unmount(app),
  }
})
