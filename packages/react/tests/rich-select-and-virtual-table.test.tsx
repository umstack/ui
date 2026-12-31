import { act, StrictMode, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { richSelectContract } from '../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../core/test-support/virtual-table-contract.js'
import { RichSelect } from '../src/rich-select.js'
import { VirtualTable } from '../src/virtual-table.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(fn) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

function makeMount<P extends object>(render: (props: P) => ReactElement) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode>{render(current)}</StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

richSelectContract('React', makeMount(props => <RichSelect {...props} />))
virtualTableContract('React', makeMount(props => <VirtualTable {...props} />))
