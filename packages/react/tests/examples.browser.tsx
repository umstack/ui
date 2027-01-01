import type { ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import cases from 'virtual:umstack-html-parity'
import { formBrowserContract } from '../../core/test-support/form-browser-contract.js'

formBrowserContract('react', cases, ({ Example }: { Example: ComponentType }, host) => {
  const root = createRoot(host)
  flushSync(() => root.render(<Example />))
  return { destroy: () => root.unmount() }
})
