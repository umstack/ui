import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { maskedInputContract } from '../../core/test-support/masked-input-contract.js'
import { MaskedInput } from '../src/masked-input.js'

maskedInputContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><MaskedInput {...props()} /></form>, host)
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
