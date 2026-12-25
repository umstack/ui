import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import { TransferList } from '../src/transfer-list.js'

transferListContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><TransferList {...props()} /></form>, host)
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
