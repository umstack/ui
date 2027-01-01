import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../../core/test-support/form-browser-contract.js'

formBrowserContract('web', cases, ({ markup, run }: { markup: string; run: () => void }, host) => {
  host.innerHTML = markup
  run()
  return { destroy: () => host.remove() }
})
