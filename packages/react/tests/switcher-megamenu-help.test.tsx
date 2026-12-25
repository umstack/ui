import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  accountSwitcherContract,
  helpPanelContract,
  megaMenuContract,
  sampleAccountActions,
  sampleAccounts,
  sampleHelpContexts,
  sampleMegaMenuItems,
  type AccountSwitcherContractProps,
  type HelpPanelContractProps,
  type MegaMenuContractProps,
} from '../../core/test-support/switcher-megamenu-help-contracts.js'
import { AccountSwitcher } from '../src/account-switcher.js'
import { HelpPanel } from '../src/help-panel.js'
import { MegaMenu } from '../src/mega-menu.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(async () => { await fn() }) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

accountSwitcherContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<AccountSwitcherContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <AccountSwitcher {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return { container, update: next => runAct(() => setProps(next)), flush: () => runAct(() => {}), destroy: () => runAct(() => { root.unmount() }) }
})

megaMenuContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<MegaMenuContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <MegaMenu {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return { container, update: next => runAct(() => setProps(next)), flush: () => runAct(() => {}), destroy: () => runAct(() => { root.unmount() }) }
})

helpPanelContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<HelpPanelContractProps>) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = next => set(prev => ({ ...prev, ...next }))
    return <HelpPanel {...props} />
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return { container, update: next => runAct(() => setProps(next)), flush: () => runAct(() => {}), destroy: () => runAct(() => { root.unmount() }) }
})

it('renders AccountSwitcher, MegaMenu, and HelpPanel on the server', () => {
  const html = renderToString(
    <>
      <AccountSwitcher items={sampleAccounts} actions={sampleAccountActions} defaultValue="knu" />
      <MegaMenu items={sampleMegaMenuItems} label="Site nav" />
      <HelpPanel contexts={sampleHelpContexts} pageKey="/courses/intro" defaultOpen />
    </>,
  )
  expect(html).toContain('Kyiv University')
  expect(html).toContain('href="#about"')
  expect(html).toContain('Course help')
  expect(html).toContain('href="#course-guide"')
})
