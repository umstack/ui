import { StrictMode, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'

const mount = ({ Example }: { Example: ComponentType }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  flushSync(() => root.render(<StrictMode><Example /></StrictMode>))
  return { container, flush: () => flushSync(() => {}), destroy: () => flushSync(() => root.unmount()) }
}

// An update from an effect or a promise waits for React's scheduler, which `flushSync` does not run.
htmlParityContract('react', cases, (example: Parameters<typeof mount>[0]) => ({
  ...mount(example),
  flush: async () => {
    for (let turn = 0; turn < 2; turn++) await new Promise(done => setTimeout(done))
  },
}))
testingExamplesContract('react', cases, mount)
overlayMemoryContract('react', cases, mount)
