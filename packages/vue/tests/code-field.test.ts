import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { codeFieldContract } from '../../core/test-support/code-field-contract.js'
import { CodeField } from '../src/code-field.js'

codeFieldContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(CodeField, current.value)]) })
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

it('renders CodeField on the server', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(CodeField, { label: 'JSON', name: 'code', defaultValue: '{}' }) }))
  expect(html).toContain('name="code"')
})
