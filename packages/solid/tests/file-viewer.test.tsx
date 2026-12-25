import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { fileViewerContract } from '../../core/test-support/file-viewer-contract.js'
import { FileViewer } from '../src/file-viewer.js'

fileViewerContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <FileViewer {...props()} />, host)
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
