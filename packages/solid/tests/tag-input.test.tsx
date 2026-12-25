import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { tagInputContract } from '../../core/test-support/tag-input-contract.js'
import { TagInput } from '../src/tag-input.js'

tagInputContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><TagInput {...props()} /></form>, host)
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
