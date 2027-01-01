import { createApp, type Component } from 'vue'
import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../core/test-support/form-browser-contract.js'

formBrowserContract('vue', cases, ({ default: Example }: { default: Component }, host) => {
  const app = createApp(Example)
  app.mount(host)
  return { destroy: () => app.unmount() }
})
