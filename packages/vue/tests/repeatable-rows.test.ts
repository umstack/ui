import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { repeatableControl } from '@umstack/core'
import { repeatableRowContentContract, repeatableRowsContract, type RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'
import { RepeatableRows, type RepeatableRowView } from '../src/repeatable-rows.js'

const mount = (slots: Record<string, unknown> = {}) => (host: HTMLElement, initial: RepeatableRowsContractProps) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(RepeatableRows, current.value, slots)]) })
  app.mount(host)
  return {
    async update(next: RepeatableRowsContractProps) {
      current.value = { ...next }
      await nextTick()
    },
    flush: async () => {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
}

const row = ({ row }: { row: RepeatableRowView }) => [
  h('textarea', { ...repeatableControl(row, 'bio'), 'aria-label': 'Biography' }),
  h('input', { type: 'checkbox', value: 'yes', ...repeatableControl(row, 'lead'), 'aria-label': 'Leads the team' }),
  h('output', row.values.bio),
]

repeatableRowsContract('Vue', mount())
repeatableRowContentContract('Vue', mount({ row }))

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
