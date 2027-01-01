import { StrictMode, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../core/test-support/translated-examples-contract.js'
import type { I18nConfig } from '@umstack/core'
import { I18nProvider } from '../src/i18n.js'

const mount = ({ Example }: { Example: ComponentType }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  flushSync(() => root.render(<StrictMode><Example /></StrictMode>))
  return { container, flush: () => flushSync(() => {}), destroy: () => flushSync(() => root.unmount()) }
}

// An update from an effect or a promise waits for React's scheduler, which `flushSync` does not run.
const waitForScheduler = async () => {
  for (let turn = 0; turn < 2; turn++) await new Promise(done => setTimeout(done))
}

htmlParityContract('react', cases, (example: Parameters<typeof mount>[0]) => ({
  ...mount(example),
  flush: waitForScheduler,
}))
testingExamplesContract('react', cases, mount)
overlayMemoryContract('react', cases, mount)
translatedExamplesContract('react', cases, sources, ({ Example }: Parameters<typeof mount>[0], initial) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const update = (config: I18nConfig) =>
    flushSync(() => root.render(<StrictMode><I18nProvider {...config}><Example /></I18nProvider></StrictMode>))
  update(initial)
  return { container, update, flush: waitForScheduler, destroy: () => flushSync(() => root.unmount()) }
})
