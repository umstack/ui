import { createRoot } from '@remix-run/component'
import { tagInputContract } from '../../../core/test-support/tag-input-contract.js'
import type { TagInputContractProps } from '../../../core/test-support/tag-input-contract.js'
import { TagInput } from '../tag-input.js'

tagInputContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: TagInputContractProps) => {
    root.render(<form><TagInput {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
