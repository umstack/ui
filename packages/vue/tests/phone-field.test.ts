import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { phoneFieldContract } from '../../core/test-support/phone-field-contract.js'
import { PhoneField } from '../src/phone-field.js'

phoneFieldContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(PhoneField, current.value)]) })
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
  const phone = ref('')
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(PhoneField, {
      value: phone.value,
      defaultCountry: 'UA',
      'onUpdate:value': (value: string) => { phone.value = value },
    }),
  })
  app.mount(host)
  try {
    const input = host.querySelector<HTMLInputElement>('.phone-field-input')!
    input.value = '0671'
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }))
    await nextTick()
    expect([phone.value, input.value]).toEqual(['+380671', '067 1'])
  } finally {
    app.unmount()
    host.remove()
  }
  const html = await renderToString(createSSRApp({ render: () => h(PhoneField, { name: 'phone', defaultValue: '+380671234567' }) }))
  expect(html).toContain('value="67 123 45 67"')
})
