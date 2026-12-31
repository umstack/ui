import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { textEditorContract } from '../../core/test-support/text-editor-contract.js'
import { TextEditor } from '../src/text-editor.js'

textEditorContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(TextEditor, current.value)]) })
  app.mount(host)
  return {
    async update(next) {
      current.value = { ...next }
      await nextTick()
    },
    flush: async () => {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
})

it('renders TextEditor on the server', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(TextEditor, { label: 'Body', name: 'body', defaultValue: '<p>Hi</p>' }) }))
  expect(html).toContain('role="textbox"')
  expect(html).toContain('name="body"')
})
