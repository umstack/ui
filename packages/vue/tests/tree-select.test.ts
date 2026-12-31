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

it('renders only the rows that changed', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(TreeSelect, { selectionMode: 'multiple', items: ['a', 'b', 'c'].map(value => ({ value, label: value })) }) })
  app.mount(host)
  try {
    // jsdom has no popovers, so this reports the opening as a browser does.
    const popover = host.querySelector('.tree-select-popover')!
    for (const type of ['beforetoggle', 'toggle']) popover.dispatchEvent(Object.assign(new Event(type), { oldState: 'closed', newState: 'open' }))
    await nextTick()
    await nextTick()
    const rows = () => [...host.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    // Vue keeps the latest virtual node on its element, and reuses it for a row that it skips.
    const nodes = () => rows().map(node => Reflect.get(node, '__vnode'))
    const before = nodes()
    rows()[1]!.click()
    await nextTick()
    expect(rows()[1]!.getAttribute('aria-checked')).toBe('true')
    const after = nodes()
    expect(after[2]).toBe(before[2])
    expect(after[1]).not.toBe(before[1])
  } finally {
    app.unmount()
    host.remove()
  }
})
