import { createRoot, type Handle, type RemixNode } from '@remix-run/component'
import cases, { sources } from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../../core/test-support/testing-examples-contract.js'
import { translatedExamplesContract } from '../../../core/test-support/translated-examples-contract.js'
import type { I18nConfig } from '@umstack/core'
import { I18nProvider } from '../i18n.js'

const mount = ({ Example }: { Example: (handle: Handle) => () => RemixNode }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  root.render(<Example />)
  root.flush()
  return { container, flush: () => root.flush(), destroy: () => root.dispose() }
}

htmlParityContract('remix', cases, mount)
testingExamplesContract('remix', cases, mount)
overlayMemoryContract('remix', cases, mount)
translatedExamplesContract('remix', cases, sources, ({ Example }: Parameters<typeof mount>[0], initial) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const update = (config: I18nConfig) => {
    root.render(<I18nProvider {...config}><Example /></I18nProvider>)
    root.flush()
  }
  update(initial)
  return { container, update, flush: () => root.flush(), destroy: () => root.dispose() }
})
