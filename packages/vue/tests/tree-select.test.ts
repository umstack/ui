import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { treeSelectContract } from '../../core/test-support/tree-select-contract.js'
import { TreeSelect } from '../src/tree-select.js'

treeSelectContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(TreeSelect, current.value)]) })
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

it('supports v-model:selected-keys and server rendering', async () => {
  const groups = ref<string[]>(['a', 'b'])
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(TreeSelect, {
      items: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
      selectionMode: 'multiple',
      clearable: true,
      selectedKeys: groups.value,
      'onUpdate:selectedKeys': (keys: string[]) => { groups.value = keys },
    }),
  })
  app.mount(host)
  try {
    expect(host.querySelector('.tree-select-value')!.textContent).toBe('A, B')
    host.querySelector<HTMLButtonElement>('.tree-select-clear')!.click()
    await nextTick()
    expect([groups.value, host.querySelector('.tree-select-value')!.textContent]).toEqual([[], 'Choose…'])
  } finally {
    app.unmount()
    host.remove()
  }
  const html = await renderToString(createSSRApp({ render: () => h(TreeSelect, { items: [{ value: 'a', label: 'Alpha' }], defaultSelectedKeys: ['a'] }) }))
  expect(html).toContain('Alpha')
})
