import { createApp, createSSRApp, h, nextTick, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it, vi } from 'vitest'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import { TransferList } from '../src/transfer-list.js'

transferListContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(TransferList, current.value)]) })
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

it('supports v-model:value, a changed name, and server rendering', async () => {
  const items = [{ value: 'anna', label: 'Anna' }, { value: 'emil', label: 'Emil' }]
  const chosen = ref<string[]>([])
  const name = ref('first')
  const host = document.createElement('form')
  document.body.append(host)
  const app = createApp({
    render: () => h(TransferList, {
      items,
      name: name.value,
      value: chosen.value,
      'onUpdate:value': (value: string[]) => { chosen.value = value },
    }),
  })
  app.mount(host)
  try {
    host.querySelector<HTMLElement>('[role="option"]')!.click()
    await nextTick()
    host.querySelector<HTMLElement>('[data-transfer-action="add"]')!.click()
    await nextTick()
    expect(chosen.value).toEqual(['anna'])
    name.value = 'second'
    await nextTick()
    expect([...new FormData(host)]).toEqual([['second', 'anna']])
  } finally {
    app.unmount()
    host.remove()
  }
  const html = await renderToString(createSSRApp({ render: () => h(TransferList, { items, defaultValue: ['emil'] }) }))
  expect(html).toContain('data-value="emil"')
})

it('does not move a selected item that is disabled in place', async () => {
  const items = reactive([{ value: 'anna', label: 'Anna', disabled: false }, { value: 'emil', label: 'Emil', disabled: false }])
  const change = vi.fn()
  const host = document.createElement('form')
  document.body.append(host)
  const app = createApp({ render: () => h(TransferList, { items, onValueChange: change }) })
  app.mount(host)
  host.querySelector<HTMLElement>('[role="option"]')!.click()
  await nextTick()
  items[0]!.disabled = true
  await nextTick()
  expect(host.querySelector('[role="option"]')!.getAttribute('aria-selected')).not.toBe('true')
  host.querySelector<HTMLElement>('[data-transfer-action="add"]')!.click()
  await nextTick()
  expect(change).not.toHaveBeenCalled()
  app.unmount()
  host.remove()
})
