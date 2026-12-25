import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { codeFieldContract } from '../../core/test-support/code-field-contract.js'
import { CodeField } from '../src/code-field.js'

codeFieldContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><CodeField {...props()} /></form>, host)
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
