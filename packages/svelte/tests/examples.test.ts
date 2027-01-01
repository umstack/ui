import { flushSync, mount as mountComponent, unmount, type Component } from 'svelte'
import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../core/test-support/translated-examples-contract.js'
import TranslatedExample from './TranslatedExample.svelte'

const mount = ({ default: Example }: { default: Component }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mountComponent(Example, { target: container })
  return { container, flush: () => flushSync(), destroy: () => unmount(app) }
}

htmlParityContract('svelte', cases, mount)
testingExamplesContract('svelte', cases, mount)
overlayMemoryContract('svelte', cases, mount)
translatedExamplesContract('svelte', cases, sources, ({ default: Example }: { default: Component }, initial) => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mountComponent(TranslatedExample, { target: container, props: { Example, initial } })
  return { container, update: app.update, flush: () => flushSync(), destroy: () => unmount(app) }
})
