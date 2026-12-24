import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { colorPickerContract } from '../../core/test-support/color-picker-contract.js'
import { ColorPicker } from '../src/color-picker.js'

colorPickerContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(ColorPicker, current.value)]) })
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
  const accent = ref('#ff0000')
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(ColorPicker, {
      value: accent.value,
      swatches: ['blue'],
      'onUpdate:value': (value: string) => { accent.value = value },
    }),
  })
  app.mount(host)
  try {
    host.querySelector<HTMLButtonElement>('.color-picker-swatch')!.click()
    await nextTick()
    expect(accent.value).toBe('#0000ff')
    expect(host.querySelector<HTMLInputElement>('.color-picker-input')!.value).toBe('#0000ff')
  } finally {
    app.unmount()
    host.remove()
  }
  const html = await renderToString(createSSRApp({ render: () => h(ColorPicker, { name: 'accent', defaultValue: 'red' }) }))
  expect(html).toContain('value="#ff0000"')
})
