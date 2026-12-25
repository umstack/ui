import { flushSync, mount, unmount } from 'svelte'
import { TESTING_CITY_OPTIONS, testingHelpersContract } from '../../core/test-support/testing-helpers-contract.js'
import TestingHelpersHost from './TestingHelpersHost.svelte'

testingHelpersContract('svelte', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = {
    selectedCity: '',
    pickedDate: '',
    activeTab: 'overview',
    agreed: false,
    notifications: false,
    title: '',
  }

  const app = mount(TestingHelpersHost, {
    target: container,
    props: { options: TESTING_CITY_OPTIONS, bag: state },
  })
  flushSync()

  return {
    container,
    getState: () => ({ ...state }),
    flush: async () => { await Promise.resolve(); flushSync() },
    destroy: () => unmount(app),
  }
})
