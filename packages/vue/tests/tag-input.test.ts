import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { tagInputContract } from '../../core/test-support/tag-input-contract.js'
import { TagInput } from '../src/tag-input.js'

tagInputContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(TagInput, current.value)]) })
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

it('renders tags on the server', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(TagInput, { label: 'Emails', defaultValue: ['anna@edu.ua'] }) }))
  expect(html).toContain('anna@edu.ua')
})
