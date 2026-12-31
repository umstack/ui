import { createApp, h, nextTick, shallowReactive } from 'vue'
import {
  accountSwitcherContract,
  helpPanelContract,
  megaMenuContract,
  type AccountSwitcherContractProps,
  type HelpPanelContractProps,
  type MegaMenuContractProps,
} from '../../core/test-support/switcher-megamenu-help-contracts.js'
import { AccountSwitcher } from '../src/account-switcher.js'
import { HelpPanel } from '../src/help-panel.js'
import { MegaMenu } from '../src/mega-menu.js'

let appCount = 0
const flush = async () => { for (let i = 0; i < 4; i++) await nextTick() }

accountSwitcherContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<AccountSwitcherContractProps>({ ...initial })
  const app = createApp({ render: () => h(AccountSwitcher, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})

megaMenuContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<MegaMenuContractProps>({ ...initial })
  const app = createApp({ render: () => h(MegaMenu, { ...state }) })
  // Vue asks each application on one page for its own prefix.
  app.config.idPrefix = `app-${++appCount}`
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})

helpPanelContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<HelpPanelContractProps>({ ...initial })
  const app = createApp({ render: () => h(HelpPanel, { ...state }) })
  app.mount(container)
  await flush()
  return { container, update: async next => { Object.assign(state, next); await flush() }, flush, destroy: () => app.unmount() }
})
