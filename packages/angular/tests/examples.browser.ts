import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../core/test-support/form-browser-contract.js'

formBrowserContract('angular', cases, async ({ ExampleComponent }: { ExampleComponent: Type<unknown> }, host) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const view = createComponent(ExampleComponent, { environmentInjector: app.injector, hostElement: host })
  app.attachView(view.hostView)
  app.tick()
  return { destroy: () => { view.destroy(); app.destroy() } }
})
