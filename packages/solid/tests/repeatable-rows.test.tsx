import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { repeatableControl } from '@umstack/core'
import { repeatableRowContentContract, repeatableRowsContract, type RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows, type RepeatableRowsProps } from '../src/repeatable-rows.js'

const mount = (extra: Partial<RepeatableRowsProps> = {}) => (host: HTMLElement, initial: RepeatableRowsContractProps) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><RepeatableRows {...props()} {...extra} /></form>, host)
  const settle = async () => {
    flush()
    await Promise.resolve()
    flush()
  }
  return {
    update: async (next: RepeatableRowsContractProps) => {
      setProps(() => ({ ...next }))
      await settle()
    },
    flush: settle,
    destroy,
  }
}

const renderRow: RepeatableRowsProps['renderRow'] = row => (
  <>
    <textarea {...repeatableControl(row(), 'bio')} aria-label="Biography" />
    <input type="checkbox" value="yes" {...repeatableControl(row(), 'lead')} aria-label="Leads the team" />
    <output>{row().values.bio}</output>
  </>
)

repeatableRowsContract('Solid', mount())
repeatableRowContentContract('Solid', mount({ renderRow }))
