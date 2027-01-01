import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../../core/test-support/translated-examples-contract.js'
import type { I18nConfig } from '@umstack/core'
import type { UmLocale } from '../elements/um-locale.js'

const mount = ({ markup, run }: { markup: string; run: () => void }) => {
  const container = document.createElement('div')
  container.innerHTML = markup
  document.body.append(container)
  run()
  return { container, flush: () => Promise.resolve(), destroy: () => container.remove() }
}

htmlParityContract('web', cases, mount)
testingExamplesContract('web', cases, mount)
overlayMemoryContract('web', cases, mount)
translatedExamplesContract('web', cases, sources, ({ markup, run }: Parameters<typeof mount>[0], initial) => {
  const provider = document.createElement('um-locale') as UmLocale
  const update = (config: I18nConfig) => {
    provider.locales = config.locales
    provider.setAttribute('lang', config.locale ?? 'en')
  }
  update(initial)
  provider.innerHTML = markup
  const container = document.createElement('div')
  container.append(provider)
  document.body.append(container)
  run()
  return { container, update, flush: () => Promise.resolve(), destroy: () => container.remove() }
})
