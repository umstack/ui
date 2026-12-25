import { createRoot } from '@remix-run/component'
import { repeatableRowsContract } from '../../../core/test-support/repeatable-rows-contract.js'
import type { RepeatableRowsContractProps } from '../../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows } from '../repeatable-rows.js'

repeatableRowsContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: RepeatableRowsContractProps) => {
    root.render(<form><RepeatableRows {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
