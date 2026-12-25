import { createRoot } from '@remix-run/component'
import { maskedInputContract } from '../../../core/test-support/masked-input-contract.js'
import type { MaskedInputContractProps } from '../../../core/test-support/masked-input-contract.js'
import { MaskedInput } from '../masked-input.js'

maskedInputContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: MaskedInputContractProps) => {
    root.render(<form><MaskedInput {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
