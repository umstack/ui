import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { cascadingSelectContract } from '../../core/test-support/cascading-select-contract.js'
import { CascadingSelect } from '../src/cascading-select.js'

cascadingSelectContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><CascadingSelect {...props()} /></form>, host)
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
