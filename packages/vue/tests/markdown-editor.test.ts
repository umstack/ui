import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { markdownEditorContract } from '../../core/test-support/markdown-editor-contract.js'
import { MarkdownEditor } from '../src/markdown-editor.js'

markdownEditorContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(MarkdownEditor, current.value)]) })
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

it('renders MarkdownEditor on the server', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(MarkdownEditor, { label: 'Doc', name: 'doc', defaultValue: '# Hello' }) }))
  expect(html).toContain('name="doc"')
  expect(html).toContain('# Hello')
})
