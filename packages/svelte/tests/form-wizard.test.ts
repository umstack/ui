import { flushSync, mount, tick, unmount } from 'svelte'
import { formWizardContract } from '../../core/test-support/form-wizard-contract.js'
import Harness from './FormWizardHarness.svelte'

formWizardContract('Svelte', (host, initial) => {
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
