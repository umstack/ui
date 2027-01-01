import { createRoot, type Handle, type RemixNode } from '@remix-run/component'
import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../../core/test-support/form-browser-contract.js'

formBrowserContract('remix', cases, ({ Example }: { Example: (handle: Handle) => () => RemixNode }, host) => {
  const root = createRoot(host)
  root.render(<Example />)
  root.flush()
  return { destroy: () => root.dispose() }
})
