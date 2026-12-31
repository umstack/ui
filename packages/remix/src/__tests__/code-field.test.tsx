import { createRoot } from '@remix-run/component'
import { codeFieldContract, type CodeFieldContractProps } from '../../../core/test-support/code-field-contract.js'
import { CodeField } from '../code-field.js'

codeFieldContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: CodeFieldContractProps) => {
    root.render(<form><CodeField {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
