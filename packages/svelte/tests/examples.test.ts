import { flushSync, mount as mountComponent, unmount, type Component } from 'svelte'
import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'

const mount = ({ default: Example }: { default: Component }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mountComponent(Example, { target: container })
  return { container, flush: () => flushSync(), destroy: () => unmount(app) }
}

htmlParityContract('svelte', cases, mount)
testingExamplesContract('svelte', cases, mount)
overlayMemoryContract('svelte', cases, mount)
