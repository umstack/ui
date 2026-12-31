import { createApp, h, nextTick, shallowReactive, type Component } from 'vue'
import { richSelectContract } from '../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../core/test-support/virtual-table-contract.js'
import { RichSelect } from '../src/rich-select.js'
import { VirtualTable } from '../src/virtual-table.js'

function makeMount<P extends object>(component: Component) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const state = shallowReactive({ ...initial })
    const app = createApp({ render: () => h(component, { ...state }) })
    app.mount(container)
    const flush = async () => { await nextTick(); await nextTick() }
    await flush()
    return {
      container,
      flush,
      destroy: () => app.unmount(),
      async update(next: Partial<P>) { Object.assign(state, next); await flush() },
    }
  }
}

richSelectContract('Vue', makeMount(RichSelect))
virtualTableContract('Vue', makeMount(VirtualTable))
