import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { maskedInputContract } from '../../core/test-support/masked-input-contract.js'
import { typeInto } from '../../core/src/__tests__/type-into.js'
import { MaskedInput } from '../src/masked-input.js'

maskedInputContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(MaskedInput, current.value)]) })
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

it('supports v-model:value and server rendering', async () => {
  const code = ref('12')
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(MaskedInput, {
      mask: 'edrpou',
      value: code.value,
      'onUpdate:value': (value: string) => { code.value = value },
    }),
  })
  app.mount(host)
  try {
    const input = host.querySelector<HTMLInputElement>('.input')!
    input.focus()
    input.setSelectionRange(2, 2)
    typeInto(input, '34')
    await nextTick()
    expect(code.value).toBe('1234')
    code.value = '5'
    await nextTick()
    expect(input.value).toBe('5')
  } finally {
    app.unmount()
    host.remove()
  }
  const html = await renderToString(createSSRApp({ render: () => h(MaskedInput, { mask: 'date', name: 'born', defaultValue: '12032024' }) }))
  expect(html).toContain('value="12.03.2024"')
  expect(html).toContain('value="12032024"')
})
