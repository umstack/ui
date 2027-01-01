import type { Component } from 'solid-js'
import { flush } from 'solid-js'
import { render } from '@solidjs/web'
import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../core/test-support/form-browser-contract.js'

formBrowserContract('solid', cases, ({ Example }: { Example: Component }, host) => {
  const destroy = render(() => <Example />, host)
  flush()
  return { destroy }
})
