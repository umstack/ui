import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'

const mount = async ({ ExampleComponent }: { ExampleComponent: Type<unknown> }) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const view = createComponent(ExampleComponent, { environmentInjector: app.injector, hostElement: container })
  app.attachView(view.hostView)
  return {
    container,
    flush: () => app.tick(),
    destroy: () => { view.destroy(); app.destroy() },
  }
}

htmlParityContract('angular', cases, mount)
testingExamplesContract('angular', cases, mount)
overlayMemoryContract('angular', cases, mount)
