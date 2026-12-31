import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { cascadingSelectContract } from '../../core/test-support/cascading-select-contract.js'
import { CascadingSelect } from '../src/cascading-select.js'

cascadingSelectContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(CascadingSelect, current.value)]) })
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

it('renders levels on the server', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h(CascadingSelect, {
      levels: [{ id: 'faculty', label: 'Faculty', options: [{ value: 'science', label: 'Science' }] }],
    }),
  }))
  expect(html).toContain('Faculty')
})
