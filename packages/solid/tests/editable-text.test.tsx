import { createSignal, flush as flushSolid } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { editableTextContract } from '../../core/test-support/editable-text-contract.js'
import { EditableText } from '../src/editable-text.js'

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

editableTextContract('Solid', makeMount(getProps => <EditableText {...getProps()} />))
