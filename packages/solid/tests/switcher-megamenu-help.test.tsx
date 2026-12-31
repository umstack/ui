import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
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

const flush = async () => { for (let i = 0; i < 4; i++) { flushSolid(); await Promise.resolve() } }

accountSwitcherContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<AccountSwitcherContractProps>({ ...initial })
  const destroy = render(() => <AccountSwitcher {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

megaMenuContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<MegaMenuContractProps>({ ...initial })
  const destroy = render(() => <MegaMenu {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

helpPanelContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<HelpPanelContractProps>({ ...initial })
  const destroy = render(() => <HelpPanel {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
