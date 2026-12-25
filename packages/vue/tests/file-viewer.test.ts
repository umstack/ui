import { createApp, h, nextTick, ref, shallowRef } from 'vue'
import { expect, it } from 'vitest'
import { fileViewerContract } from '../../core/test-support/file-viewer-contract.js'
import { FileViewer } from '../src/file-viewer.js'

fileViewerContract('Vue', (host, initial) => {
  const current = shallowRef({ ...initial })
  const app = createApp({ render: () => h(FileViewer, current.value) })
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

it('supports v-model:index', async () => {
  const index = ref(0)
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(FileViewer, {
      files: ['/a.zip', '/b.zip'],
      index: index.value,
      'onUpdate:index': (next: number) => { index.value = next },
    }),
  })
  app.mount(host)
  try {
    host.querySelector<HTMLButtonElement>('[data-file-action="next"]')!.click()
    await nextTick()
    expect([index.value, host.querySelector('.file-viewer-name')!.textContent]).toEqual([1, 'b.zip'])
  } finally {
    app.unmount()
    host.remove()
  }
})
