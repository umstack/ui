import type { Component } from 'solid-js'
import { flush } from 'solid-js'
import { render } from '@solidjs/web'
import cases from 'virtual:umstack-html-parity'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { overlayMemoryContract } from '../../core/test-support/overlay-memory-contract.js'
import { testingExamplesContract } from '../../core/test-support/testing-examples-contract.js'

const mount = ({ Example }: { Example: Component }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const destroy = render(() => <Example />, container)
  return { container, flush, destroy }
}

htmlParityContract('solid', cases, mount)
testingExamplesContract('solid', cases, mount)
overlayMemoryContract('solid', cases, mount)
