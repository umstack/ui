import { createRoot } from '@remix-run/component'
import { treeSelectContract } from '../../../core/test-support/tree-select-contract.js'
import type { TreeSelectContractProps } from '../../../core/test-support/tree-select-contract.js'
import { TreeSelect } from '../tree-select.js'

treeSelectContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: TreeSelectContractProps) => {
    root.render(<form><TreeSelect {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
