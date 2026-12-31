import { createSignal, flush as flushSolid } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { richSelectContract } from '../../core/test-support/rich-select-contract.js'
import { virtualTableContract } from '../../core/test-support/virtual-table-contract.js'
import { RichSelect } from '../src/rich-select.js'
import { VirtualTable } from '../src/virtual-table.js'

function makeMount<P extends object>(view: (getProps: () => P) => JSX.Element) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const [props, setProps] = createSignal<{ value: P }>({ value: initial })
    const destroy = render(() => view(() => props().value), container)
    const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
    await flush()
    return {
      container,
      flush,
      destroy,
      async update(next: Partial<P>) { setProps(prev => ({ value: { ...prev.value, ...next } })); await flush() },
    }
  }
}

richSelectContract('Solid', makeMount(getProps => <RichSelect {...getProps()} />))
virtualTableContract('Solid', makeMount(getProps => <VirtualTable {...getProps()} />))
