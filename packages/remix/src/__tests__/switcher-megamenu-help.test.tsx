import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import {
  accountSwitcherContract,
  helpPanelContract,
  megaMenuContract,
  type AccountSwitcherContractProps,
  type HelpPanelContractProps,
  type MegaMenuContractProps,
} from '../../../core/test-support/switcher-megamenu-help-contracts.js'
import { AccountSwitcher } from '../account-switcher.js'
import { HelpPanel } from '../help-panel.js'
import { MegaMenu } from '../mega-menu.js'

accountSwitcherContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<AccountSwitcherContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <AccountSwitcher {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})

megaMenuContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<MegaMenuContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <MegaMenu {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})

helpPanelContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<HelpPanelContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <HelpPanel {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})
