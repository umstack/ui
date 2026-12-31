import '@angular/compiler'
import { Component, createComponent, PLATFORM_ID, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { I18nConfig } from '@umstack/core'
import { vi } from 'vitest'
import { localizedPage, localizedPageContract } from '../../core/test-support/localized-page-contract.js'
import { UmDurationField } from '../dist/duration-field.js'
import { UmI18nProvider } from '../dist/i18n.js'
import { UmRepeatRule } from '../dist/repeat-rule.js'
import { UmSeatMap } from '../dist/seat-map.js'

class PageHost {
  readonly page = localizedPage
  readonly config = signal<I18nConfig>({})
}
Component({
  standalone: true,
  imports: [UmI18nProvider, UmSeatMap, UmDurationField, UmRepeatRule],
  template: `
    <um-i18n-provider [locale]="config().locale" [locales]="config().locales">
      <um-seat-map [items]="page.seatMap.items" [label]="page.seatMap.label" [name]="page.seatMap.name" />
      <um-duration-field [defaultValue]="page.durationField.defaultValue" />
      <um-repeat-rule [defaultValue]="page.repeatRule.defaultValue" [startDate]="page.repeatRule.startDate" />
    </um-i18n-provider>`,
})(PageHost)

async function start(host: HTMLElement, config: I18nConfig, platform: 'browser' | 'server' = 'browser') {
  const app = await createApplication({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: platform }] })
  if (platform === 'server') vi.stubGlobal('ngServerMode', true)
  const ref = createComponent(PageHost, { environmentInjector: app.injector, hostElement: host })
  ref.instance.config.set(config)
  app.attachView(ref.hostView)
  const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
  await flush()
  return {
    flush,
    destroy() { ref.destroy(); app.destroy() },
    async update(next: I18nConfig) { ref.instance.config.set(next); await flush() },
  }
}

// Hydration needs `@angular/platform-server`, which this workspace does not install. Only the markup is checked.
localizedPageContract('Angular', {
  mount: start,
  serverHasDocument: true,
  async renderServer(config) {
    const host = document.createElement('div')
    const page = await start(host, config, 'server')
    const html = host.innerHTML
    page.destroy()
    return html
  },
})
