import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows } from '../src/repeatable-rows.js'

repeatableRowsContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(RepeatableRows, current.value)]) })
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

it('renders rows on the server', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h(RepeatableRows, {
      name: 'members',
      fields: [{ name: 'name', label: 'Name' }],
      defaultValue: [{ name: 'Olena' }],
    }),
  }))
  expect(html).toContain('name="members[0].name"')
})
