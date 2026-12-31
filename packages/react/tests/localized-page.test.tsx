import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import type { I18nConfig } from '@umstack/core'
import { localizedPage, localizedPageContract } from '../../core/test-support/localized-page-contract.js'
import { DurationField } from '../src/duration-field.js'
import { I18nProvider } from '../src/i18n.js'
import { RepeatRule } from '../src/repeat-rule.js'
import { SeatMap } from '../src/seat-map.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(fn) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

const page = (config: I18nConfig) => (
  <StrictMode>
    <I18nProvider {...config}>
      <SeatMap {...localizedPage.seatMap} />
      <DurationField {...localizedPage.durationField} />
      <RepeatRule {...localizedPage.repeatRule} />
    </I18nProvider>
  </StrictMode>
)

async function start(create: () => Root) {
  let root!: Root
  await runAct(async () => { root = create() })
  return {
    update: (config: I18nConfig) => runAct(async () => { root.render(page(config)) }),
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
}

localizedPageContract('React', {
  mount: (host, config) => start(() => {
    const root = createRoot(host)
    root.render(page(config))
    return root
  }),
  renderServer: config => renderToString(page(config)),
  hydrate: (host, config) => start(() => hydrateRoot(host, page(config))),
})
