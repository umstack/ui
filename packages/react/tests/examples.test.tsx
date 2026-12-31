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

htmlParityContract('react', cases, mount)
testingExamplesContract('react', cases, mount)
overlayMemoryContract('react', cases, mount)
