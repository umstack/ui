import { flushSync, mount, unmount, type Component } from 'svelte'
import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../core/test-support/form-browser-contract.js'

formBrowserContract('svelte', cases, ({ default: Example }: { default: Component }, host) => {
  const app = mount(Example, { target: host })
  flushSync()
  return { destroy: () => unmount(app) }
})
