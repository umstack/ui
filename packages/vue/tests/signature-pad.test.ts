import { createApp, h, nextTick, ref } from 'vue'
import { expect, it } from 'vitest'
import { formatSignature } from '@umstack/core'
import { signaturePadContract } from '../../core/test-support/signature-pad-contract.js'
import { SignaturePad } from '../src/signature-pad.js'

signaturePadContract('Vue', (host, initial) => {
  const current = ref({ ...initial })
  const app = createApp({ render: () => h('form', [h(SignaturePad, current.value)]) })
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

it('supports v-model:value', async () => {
  const signature = ref(formatSignature({ kind: 'typed', name: 'Olena' }))
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(SignaturePad, { value: signature.value, 'onUpdate:value': (value: string) => { signature.value = value } }),
  })
  app.mount(host)
  try {
    host.querySelector<HTMLButtonElement>('[data-action="clear"]')!.click()
    await nextTick()
    expect([signature.value, host.querySelector<HTMLInputElement>('.signature-pad-input')!.value]).toEqual(['', ''])
  } finally {
    app.unmount()
    host.remove()
  }
})
