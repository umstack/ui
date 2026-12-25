import { createRoot } from '@remix-run/component'
import { fileViewerContract } from '../../../core/test-support/file-viewer-contract.js'
import type { FileViewerContractProps } from '../../../core/test-support/file-viewer-contract.js'
import { FileViewer } from '../file-viewer.js'

fileViewerContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: FileViewerContractProps) => {
    root.render(<FileViewer {...props} />)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
