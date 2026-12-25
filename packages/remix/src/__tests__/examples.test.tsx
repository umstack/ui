import { createRoot, type Handle, type RemixNode } from '@remix-run/component'
import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../../core/test-support/testing-examples-contract.js'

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
