import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { signaturePadContract } from '../../core/test-support/signature-pad-contract.js'
import { SignaturePad } from '../src/signature-pad.js'

signaturePadContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><SignaturePad {...props()} /></form>, host)
  const settle = async () => {
    flush()
    await Promise.resolve()
    flush()
  }
  return {
    update: async next => {
      setProps(() => ({ ...next }))
      await settle()
    },
    flush: settle,
    destroy,
  }
})
