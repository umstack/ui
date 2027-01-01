import { createApp, h, nextTick, shallowReactive } from 'vue'
import { editableTextContract } from '../../core/test-support/editable-text-contract.js'
import { EditableText } from '../src/editable-text.js'

editableTextContract('Vue', async (initial, parent = document.body) => {
  const container = document.createElement('div')
  parent.append(container)
  const state = shallowReactive({ ...initial })
  const app = createApp({ render: () => h(EditableText, { ...state }) })
  app.mount(container)
  return {
    container,
    flush: () => nextTick(),
    destroy: () => app.unmount(),
    async update(next) { Object.assign(state, next); await nextTick() },
  }
})
