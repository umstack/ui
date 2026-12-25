import { createRoot } from '@remix-run/component'
import { diffViewerContract } from '../../../core/test-support/diff-viewer-contract.js'
import { DiffViewer } from '../diff-viewer.js'

diffViewerContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => {
    root.render(<DiffViewer {...current} />)
    root.flush()
  }
  const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
  draw()
  return {
    container,
    flush,
    destroy: () => root.dispose(),
    async update(next) {
      current = { ...current, ...next }
      draw()
      await flush()
    },
  }
})
