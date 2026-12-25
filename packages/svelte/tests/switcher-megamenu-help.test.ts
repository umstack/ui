import { flushSync, mount, tick, unmount } from 'svelte'
import {
  accountSwitcherContract,
  helpPanelContract,
  megaMenuContract,
} from '../../core/test-support/switcher-megamenu-help-contracts.js'
import Harness from './SwitcherMegaMenuHelpHarness.svelte'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSync(); await tick() } }

accountSwitcherContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'switcher', switcherInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateSwitcher(next); await flush() }, flush, destroy: () => unmount(app) }
})

megaMenuContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'mega', megaInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateMega(next); await flush() }, flush, destroy: () => unmount(app) }
})

helpPanelContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { mode: 'help', helpInitial: initial } })
  await flush()
  return { container, update: async next => { app.updateHelp(next); await flush() }, flush, destroy: () => unmount(app) }
})
