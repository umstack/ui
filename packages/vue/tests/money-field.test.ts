import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { moneyFieldContract } from '../../core/test-support/money-field-contract.js'
import { MoneyField } from '../src/money-field.js'

moneyFieldContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(MoneyField, current.value)]) })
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

it('supports v-model for the amount and the currency, and server rendering', async () => {
  const price = ref('10')
  const currency = ref('UAH')
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(MoneyField, {
      value: price.value,
      currency: currency.value,
      currencies: ['UAH', 'JPY'],
      'onUpdate:value': (value: string) => { price.value = value },
      'onUpdate:currency': (value: string) => { currency.value = value },
    }),
  })
  app.mount(host)
  try {
    const select = host.querySelector('select')!
    select.value = 'JPY'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await nextTick()
    expect([price.value, currency.value, select.value]).toEqual(['10', 'JPY', 'JPY'])
    host.querySelector<HTMLButtonElement>('.number-input-stepper')!.click()
    await nextTick()
    expect([price.value, host.querySelector<HTMLInputElement>('.money-field-input')!.value]).toEqual(['11', '11'])
  } finally {
    app.unmount()
    host.remove()
  }
  const html = await renderToString(createSSRApp({ render: () => h(MoneyField, { name: 'price', locale: 'en-US', defaultValue: '1234.5' }) }))
  expect(html).toContain('value="1,234.50"')
  expect(html).toContain('value="1234.50"')
})
