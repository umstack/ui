import { createRoot } from '@remix-run/component'
import { moneyFieldContract } from '../../../core/test-support/money-field-contract.js'
import type { MoneyFieldContractProps } from '../../../core/test-support/money-field-contract.js'
import { MoneyField } from '../money-field.js'

moneyFieldContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: MoneyFieldContractProps) => {
    root.render(<form><MoneyField {...props} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
