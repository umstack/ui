import { createRoot } from '@remix-run/component'
import { transferListContract } from '../../../core/test-support/transfer-list-contract.js'
import type { TransferListContractProps } from '../../../core/test-support/transfer-list-contract.js'
import { TransferList } from '../transfer-list.js'

transferListContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: TransferListContractProps) => {
    root.render(<form><TransferList {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
