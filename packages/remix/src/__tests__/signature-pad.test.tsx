import { createRoot } from '@remix-run/component'
import { signaturePadContract } from '../../../core/test-support/signature-pad-contract.js'
import type { SignaturePadContractProps } from '../../../core/test-support/signature-pad-contract.js'
import { SignaturePad } from '../signature-pad.js'

signaturePadContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: SignaturePadContractProps) => {
    root.render(<form><SignaturePad {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
