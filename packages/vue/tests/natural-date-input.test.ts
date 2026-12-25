import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { naturalDateInputContract } from '../../core/test-support/natural-date-input-contract.js'
import { NaturalDateInput } from '../src/natural-date-input.js'

naturalDateInputContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(NaturalDateInput, current.value)]) })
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

it('supports v-model and server rendering', async () => {
  const due = ref('2026-12-25')
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(NaturalDateInput, {
      value: due.value,
      locale: 'uk-UA',
      referenceDate: '2026-12-25',
      'onUpdate:value': (value: string) => { due.value = value },
    }),
  })
  app.mount(host)
  try {
    const input = host.querySelector<HTMLInputElement>('.natural-date-input-field')!
    input.value = 'завтра'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()
    expect(due.value).toBe('2026-12-26')
  } finally {
    app.unmount()
    host.remove()
  }

  const html = await renderToString(createSSRApp({
    render: () => h(NaturalDateInput, { name: 'due', locale: 'en-US', defaultValue: '2026-01-15' }),
  }))
  expect(html).toContain('value="2026-01-15"')
})
