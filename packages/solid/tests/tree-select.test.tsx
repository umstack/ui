import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { treeSelectContract } from '../../core/test-support/tree-select-contract.js'
import { TreeSelect } from '../src/tree-select.js'

treeSelectContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><TreeSelect {...props()} /></form>, host)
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
