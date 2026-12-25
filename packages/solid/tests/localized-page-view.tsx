import { renderToString } from '@solidjs/web'
import type { I18nConfig } from '@umstack/core'
import type { localizedPage } from '../../core/test-support/localized-page-contract.js'
import { DurationField } from '../src/duration-field.js'
import { I18nProvider } from '../src/i18n.js'
import { RepeatRule } from '../src/repeat-rule.js'
import { SeatMap } from '../src/seat-map.js'

export function LocalizedPage(props: { page: typeof localizedPage; config: I18nConfig }) {
  return (
    <I18nProvider locale={props.config.locale} locales={props.config.locales}>
      <SeatMap {...props.page.seatMap} />
      <DurationField {...props.page.durationField} />
      <RepeatRule {...props.page.repeatRule} />
    </I18nProvider>
  )
}

/** Runs in Vite's server build, where Solid writes strings instead of elements. */
export const renderPage = (page: typeof localizedPage, config: I18nConfig): string =>
  renderToString(() => <LocalizedPage page={page} config={config} />)
