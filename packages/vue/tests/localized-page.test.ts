import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import type { I18nConfig } from '@umstack/core'
import { localizedPage, localizedPageContract } from '../../core/test-support/localized-page-contract.js'
import { DurationField } from '../src/duration-field.js'
import { I18nProvider } from '../src/i18n.js'
import { RepeatRule } from '../src/repeat-rule.js'
import { SeatMap } from '../src/seat-map.js'

function page(create: typeof createApp, initial: I18nConfig) {
  const config = shallowRef(initial)
  const app = create({
    render: () => h(I18nProvider, config.value, {
      default: () => [
        h(SeatMap, localizedPage.seatMap),
        h(DurationField, localizedPage.durationField),
        h(RepeatRule, localizedPage.repeatRule),
      ],
    }),
  })
  const flush = async () => { await nextTick(); await nextTick() }
  return {
    app,
    flush,
    destroy: () => app.unmount(),
    async update(next: I18nConfig) { config.value = next; await flush() },
  }
}

function start(create: typeof createApp, host: HTMLElement, config: I18nConfig) {
  const view = page(create, config)
  view.app.mount(host)
  return view
}

localizedPageContract('Vue', {
  mount: (host, config) => start(createApp, host, config),
  renderServer: config => renderToString(page(createSSRApp, config).app),
  hydrate: (host, config) => start(createSSRApp, host, config),
})
