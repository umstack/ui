import { createRoot } from '@remix-run/component'
import { naturalDateInputContract } from '../../../core/test-support/natural-date-input-contract.js'
import type { NaturalDateInputContractProps } from '../../../core/test-support/natural-date-input-contract.js'
import { NaturalDateInput } from '../natural-date-input.js'

naturalDateInputContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: NaturalDateInputContractProps) => {
    root.render(<form><NaturalDateInput {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
