import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../../core/test-support/testing-examples-contract.js'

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
