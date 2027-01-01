import { createApp, h, nextTick, shallowRef, type Component } from 'vue'
import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../core/test-support/translated-examples-contract.js'
import type { I18nConfig } from '@umstack/core'
import { I18nProvider } from '../src/i18n.js'

const mount = ({ default: Example }: { default: Component }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp(Example)
  app.mount(container)
  return { container, flush: () => nextTick(), destroy: () => app.unmount() }
}

htmlParityContract('vue', cases, mount)
testingExamplesContract('vue', cases, mount)
overlayMemoryContract('vue', cases, mount)
translatedExamplesContract('vue', cases, sources, ({ default: Example }: { default: Component }, initial) => {
  const config = shallowRef(initial)
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({ render: () => h(I18nProvider, config.value, { default: () => h(Example) }) })
  app.mount(container)
  return {
    container,
    update: (next: I18nConfig) => { config.value = next },
    flush: () => nextTick(),
    destroy: () => app.unmount(),
  }
})
