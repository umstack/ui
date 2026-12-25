import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { formatSignature } from '@umstack/core'
import { signaturePadContract } from '../../core/test-support/signature-pad-contract.js'
import { SignaturePad } from '../src/signature-pad.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

signaturePadContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(<StrictMode><form><SignaturePad {...props} /></form></StrictMode>)
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders the signature on the server', () => {
  const value = renderToString(<SignaturePad label="Signature" name="signature" defaultValue={formatSignature({ kind: 'drawn', path: 'M1 2L3 4' })} />)
  expect(value).toContain('d="M1 2L3 4"')
  expect(value).not.toContain('data-blank')
  expect(value).toMatch(/name="signature" value="&lt;svg /)
})
