import { createApp, nextTick, type Component } from 'vue'
import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'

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
