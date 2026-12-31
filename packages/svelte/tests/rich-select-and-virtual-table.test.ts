import { flushSync, mount, tick, unmount } from 'svelte'
import { richSelectContract } from '../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../core/test-support/virtual-table-contract.js'
import Harness from './ViewsHarness.svelte'

const makeMount = (name: 'RichSelect' | 'VirtualTable') => async (props: object, parent: HTMLElement = document.body) => {
  const container = document.createElement('div')
  parent.append(container)
  const app = mount(Harness, { target: container, props: { name, initial: props } })
  const flush = async () => { flushSync(); await tick(); flushSync() }
  await flush()
  return {
    container,
    flush,
    destroy: () => unmount(app),
    async update(next: object) { app.update(next); await flush() },
  }
}

richSelectContract('Svelte', makeMount('RichSelect'))
virtualTableContract('Svelte', makeMount('VirtualTable'))
