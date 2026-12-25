import { createApp, h, nextTick, ref } from 'vue'
import type { Component } from 'vue'
import { dialogCommandContract } from '../../core/test-support/dialog-command-contract.js'
import { AlertDialog } from '../src/alert-dialog'
import { Drawer } from '../src/drawer'
import { Modal } from '../src/modal'

const components: Record<string, Component> = { modal: Modal, drawer: Drawer, 'alert-dialog': AlertDialog }

dialogCommandContract('Vue', ({ kind, id, accept, extra }) => {
  const container = document.createElement('div')
  document.body.append(container)
  const open = ref(false)
  const app = createApp({
    render: () => h(components[kind]!, {
      ...extra,
      id,
      open: open.value,
      'onUpdate:open': (next: boolean) => { if (accept) open.value = next },
    }),
  })
  app.mount(container)
  return {
    container,
    isOpen: () => open.value,
    flush: async () => {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
})
