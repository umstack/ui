import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows } from '../src/repeatable-rows.js'

repeatableRowsContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><RepeatableRows {...props()} /></form>, host)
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
