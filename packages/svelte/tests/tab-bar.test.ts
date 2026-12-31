import { flushSync, mount, tick, unmount } from 'svelte'
import { tabBarContract } from '../../core/test-support/tab-bar-contract.js'
import Harness from './TabBarHarness.svelte'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSync(); await tick() } }

tabBarContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  await flush()
  return { container, update: async next => { app.update(next); await flush() }, flush, destroy: () => unmount(app) }
})
