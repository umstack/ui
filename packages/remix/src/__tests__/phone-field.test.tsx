import { createRoot } from '@remix-run/component'
import { phoneFieldContract } from '../../../core/test-support/phone-field-contract.js'
import type { PhoneFieldContractProps } from '../../../core/test-support/phone-field-contract.js'
import { PhoneField } from '../phone-field.js'

phoneFieldContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: PhoneFieldContractProps) => {
    root.render(<form><PhoneField {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
