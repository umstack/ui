import { createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import type { I18nConfig } from '@umstack/core'
import { localizedPage, localizedPageContract } from '../../../core/test-support/localized-page-contract.js'
import { DurationField } from '../duration-field.js'
import { I18nProvider } from '../i18n.js'
import { RepeatRule } from '../repeat-rule.js'
import { SeatMap } from '../seat-map.js'

const page = (config: I18nConfig) => (
  <I18nProvider {...config}>
    <SeatMap {...localizedPage.seatMap} />
    <DurationField {...localizedPage.durationField} />
    <RepeatRule {...localizedPage.repeatRule} />
  </I18nProvider>
)

/** `createRoot` takes over the markup that is already in the host. */
function start(host: HTMLElement, config: I18nConfig) {
  const root = createRoot(host)
  const update = (next: I18nConfig) => { root.render(page(next)); root.flush() }
  update(config)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush(); await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
}

localizedPageContract('Remix', {
  mount: start,
  renderServer: config => renderToString(page(config)),
  hydrate: start,
})
