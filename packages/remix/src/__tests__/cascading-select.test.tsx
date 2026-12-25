import { createRoot } from '@remix-run/component'
import { cascadingSelectContract } from '../../../core/test-support/cascading-select-contract.js'
import type { CascadingSelectContractProps } from '../../../core/test-support/cascading-select-contract.js'
import { CascadingSelect } from '../cascading-select.js'

cascadingSelectContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: CascadingSelectContractProps) => {
    root.render(<form><CascadingSelect {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
