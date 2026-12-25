import { createApp, h, nextTick, ref, shallowReactive } from 'vue'
import { afterEach, expect, it } from 'vitest'
import { diffViewerContract } from '../../core/test-support/diff-viewer-contract.js'
import { DiffViewer } from '../src/diff-viewer.js'
import type { DiffViewerView } from '../src/diff-viewer.js'

diffViewerContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive({ ...initial })
  const app = createApp({ render: () => h(DiffViewer, { ...state }) })
  app.mount(container)
  const flush = async () => { await nextTick(); await nextTick() }
  await flush()
  return {
    container,
    flush,
    destroy: () => app.unmount(),
    async update(next) {
      Object.assign(state, next)
      await flush()
    },
  }
})

afterEach(() => document.body.replaceChildren())

it('supports v-model:view and forwards attributes to the region', async () => {
  const view = ref<DiffViewerView>('split')
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({
    render: () => h(DiffViewer, { oldText: 'a', newText: 'b', id: 'rules', class: 'wide', view: view.value, 'onUpdate:view': next => { view.value = next } }),
  })
  app.mount(container)
  container.querySelectorAll<HTMLButtonElement>('.diff-viewer-view')[1]!.click()
  await nextTick()
  expect(view.value).toBe('unified')
  expect(container.querySelector('#rules')!.className).toBe('diff-viewer wide')
  expect(container.querySelector('table')!.dataset.view).toBe('unified')
  app.unmount()
})
