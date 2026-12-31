import { createRoot } from '@remix-run/component'
import { richSelectContract } from '../../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../../core/test-support/virtual-table-contract.js'
import { RichSelect } from '../rich-select.js'
import { VirtualTable } from '../virtual-table.js'

function makeMount<P extends object>(render: (props: P) => ReturnType<typeof RichSelect> extends () => infer R ? R : never) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => { root.render(render(current)); root.flush() }
    const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
    draw()
    return {
      container,
      flush,
      destroy: () => root.dispose(),
      async update(next: Partial<P>) {
        current = { ...current, ...next }
        draw()
        await flush()
      },
    }
  }
}

richSelectContract('Remix', makeMount(props => <RichSelect {...props} />))
virtualTableContract('Remix', makeMount(props => <VirtualTable {...props} />))
