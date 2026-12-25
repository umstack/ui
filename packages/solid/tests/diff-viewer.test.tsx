import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import { diffViewerContract } from '../../core/test-support/diff-viewer-contract.js'
import { DiffViewer } from '../src/diff-viewer.js'

diffViewerContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal(initial)
  const destroy = render(() => <DiffViewer {...props()} />, container)
  const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
  await flush()
  return {
    container,
    flush,
    destroy,
    async update(next) {
      setProps(previous => ({ ...previous, ...next }))
      await flush()
    },
  }
})
