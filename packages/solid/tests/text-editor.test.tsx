import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { textEditorContract } from '../../core/test-support/text-editor-contract.js'
import { TextEditor } from '../src/text-editor.js'

textEditorContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><TextEditor {...props()} /></form>, host)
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
