import { richSelectContract } from '../../test-support/rich-select-contract.js'
import { virtualTableContract } from '../../test-support/virtual-table-contract.js'
import { RichSelectController } from '../rich-select.js'
import type { RichSelectOptions } from '../rich-select.js'
import { VirtualTableController } from '../virtual-table.js'
import type { VirtualTableOptions } from '../virtual-table.js'

function connect<Options>(Controller: typeof RichSelectController | typeof VirtualTableController, initial: Options, parent: HTMLElement) {
  let options = initial
  const container = document.createElement('section')
  parent.append(container)
  const controller = new (Controller as new (root: HTMLElement, read: () => Options) => RichSelectController)(container, () => options)
  controller.connect()
  return {
    container,
    update: async (props: Partial<Options>) => { options = { ...options, ...props }; controller.sync() },
    flush: async () => {},
    destroy: () => controller.disconnect(),
  }
}

richSelectContract('Core', async (props: RichSelectOptions, form) => connect(RichSelectController, props, form))
virtualTableContract('Core', async (props: VirtualTableOptions) => connect(VirtualTableController, props, document.body))
