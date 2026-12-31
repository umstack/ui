import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { markdownEditorContract } from '../../core/test-support/markdown-editor-contract.js'
import { MarkdownEditor } from '../src/markdown-editor.js'

markdownEditorContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><MarkdownEditor {...props()} /></form>, host)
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
