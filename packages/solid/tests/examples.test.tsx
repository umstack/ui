import type { Component } from 'solid-js'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../core/test-support/translated-examples-contract.js'
import type { I18nConfig } from '@umstack/core'
import { I18nProvider } from '../src/i18n.js'

const mount = ({ Example }: { Example: Component }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const destroy = render(() => <Example />, container)
  return { container, flush, destroy }
}

htmlParityContract('solid', cases, mount)
testingExamplesContract('solid', cases, mount)
overlayMemoryContract('solid', cases, mount)
translatedExamplesContract('solid', cases, sources, ({ Example }: { Example: Component }, initial) => {
  const [config, setConfig] = createSignal<I18nConfig>(initial)
  const container = document.createElement('div')
  document.body.append(container)
  const destroy = render(() => <I18nProvider locale={config().locale} locales={config().locales}><Example /></I18nProvider>, container)
  return { container, update: (next: I18nConfig) => { setConfig(next) }, flush, destroy }
})
