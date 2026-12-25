import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { maskedInputContract } from '../../core/test-support/masked-input-contract.js'
import { MaskedInput } from '../src/masked-input.js'

// `act` cannot be nested, and the contract's owner answers an edit from inside the callback.
maskedInputContract('React', (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => flushSync(() => {
    root.render(<StrictMode><form><MaskedInput {...props} /></form></StrictMode>)
  })
  update(initial)
  return {
    update,
    flush: async () => {
      await Promise.resolve()
      flushSync(() => {})
    },
    destroy: () => root.unmount(),
  }
})

it('renders its first value on the server', () => {
  const html = renderToString(<MaskedInput mask="iban" name="account" defaultValue="UA2132" />)
  expect(html).toContain('value="UA21 32"')
  expect(html).toMatch(/type="hidden"[^>]*value="UA2132"/)
})
