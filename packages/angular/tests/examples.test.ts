import '@angular/compiler'
import { NgComponentOutlet } from '@angular/common'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../core/test-support/translated-examples-contract.js'
import { UmI18nProvider } from '../dist/i18n.js'
import type { I18nConfig } from '@umstack/core'

const mount = async <T>({ ExampleComponent }: { ExampleComponent: Type<T> }, prepare?: (instance: T) => void) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const view = createComponent(ExampleComponent, { environmentInjector: app.injector, hostElement: container })
  if (prepare) prepare(view.instance)
  app.attachView(view.hostView)
  return {
    container,
    instance: view.instance,
    flush: () => app.tick(),
    destroy: () => { view.destroy(); app.destroy() },
  }
}

const mountExample = (example: { ExampleComponent: Type<unknown> }) => mount(example)

htmlParityContract('angular', cases, mountExample)
testingExamplesContract('angular', cases, mountExample)
overlayMemoryContract('angular', cases, mountExample)
class TranslatedExample {
  readonly example = signal<Type<unknown> | null>(null)
  readonly config = signal<I18nConfig>({})
}
Component({
  standalone: true,
  imports: [NgComponentOutlet, UmI18nProvider],
  template: `
    <um-i18n-provider [locale]="config().locale" [locales]="config().locales">
      <ng-container *ngComponentOutlet="example()" />
    </um-i18n-provider>`,
})(TranslatedExample)

translatedExamplesContract('angular', cases, sources, async ({ ExampleComponent }: Parameters<typeof mount>[0], initial) => {
  const page = await mount({ ExampleComponent: TranslatedExample }, view => {
    view.example.set(ExampleComponent)
    view.config.set(initial)
  })
  return { ...page, update: (config: I18nConfig) => page.instance.config.set(config) }
})
