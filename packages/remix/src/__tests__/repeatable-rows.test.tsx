import { createRoot } from '@remix-run/component'
import { repeatableControl } from '@umstack/core'
import { repeatableRowContentContract, repeatableRowsContract } from '../../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows, type RepeatableRowsProps, type RepeatableRowView } from '../repeatable-rows.js'

const mount = (extra: Partial<RepeatableRowsProps> = {}) => (host: HTMLElement, initial: RepeatableRowsProps) => {
  const root = createRoot(host)
  const update = (props: RepeatableRowsProps) => {
    root.render(<form><RepeatableRows {...props} {...extra} /></form>)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
}

const renderRow = (row: RepeatableRowView) => (
  <>
    <textarea {...repeatableControl(row, 'bio')} aria-label="Biography" />
    <input type="checkbox" value="yes" {...repeatableControl(row, 'lead')} aria-label="Leads the team" />
    <output>{row.values.bio}</output>
  </>
)

repeatableRowsContract('Remix', mount())
repeatableRowContentContract('Remix', mount({ renderRow }))
