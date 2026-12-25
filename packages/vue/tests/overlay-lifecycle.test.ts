import { createApp, defineComponent, h, nextTick, ref } from 'vue'
import { Drawer, DrawerBody, DrawerHeader, Modal, ModalBody, ModalHeader } from '../src/index.js'
import { overlayLifecycleContract } from '../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('Vue', {
  async mountNested(host) {
    const outer = ref(false)
    const inner = ref(false)
    const app = createApp(defineComponent({
      setup: () => () => [
        h(Modal, { id: 'outer', open: outer.value, 'onUpdate:open': (v: boolean | undefined) => { outer.value = !!v } }, () => [
          h(ModalHeader, () => 'Outer'),
          h(ModalBody, () => h('button', { id: 'inner-trigger', type: 'button' }, 'Open inner')),
        ]),
        h(Modal, { id: 'inner', open: inner.value, 'onUpdate:open': (v: boolean | undefined) => { inner.value = !!v } }, () => [
          h(ModalHeader, () => 'Inner'),
          h(ModalBody, () => 'Nested'),
        ]),
      ],
    }))
    app.mount(host)
    await nextTick()
    return {
      openOuter: async () => { outer.value = true; await nextTick() },
      openInner: async () => { inner.value = true; await nextTick() },
      outerDialog: () => host.querySelector<HTMLDialogElement>('#outer')!,
      innerDialog: () => host.querySelector<HTMLDialogElement>('#inner')!,
      innerTrigger: () => host.querySelector<HTMLElement>('#inner-trigger')!,
      flush: () => nextTick(),
      destroy: () => { app.unmount() },
    }
  },
  async mountQueued(host, queue) {
    const firstOpen = ref(false)
    const secondOpen = ref(false)
    const showFirst = ref(true)
    const app = createApp(defineComponent({
      setup: () => () => [
        showFirst.value
          ? h(Modal, { id: 'q1', open: firstOpen.value, queue, 'onUpdate:open': (v: boolean | undefined) => { firstOpen.value = !!v } }, () => h(ModalHeader, () => 'First'))
          : null,
        h(Modal, { id: 'q2', open: secondOpen.value, queue, 'onUpdate:open': (v: boolean | undefined) => { secondOpen.value = !!v } }, () => h(ModalHeader, () => 'Second')),
      ],
    }))
    app.mount(host)
    await nextTick()
    return {
      openFirst: async () => { firstOpen.value = true; await nextTick() },
      openSecond: async () => { secondOpen.value = true; await nextTick() },
      closeFirst: async () => { firstOpen.value = false; await nextTick() },
      unmountFirst: async () => { showFirst.value = false; await nextTick() },
      firstDialog: () => host.querySelector<HTMLDialogElement>('#q1'),
      secondDialog: () => host.querySelector<HTMLDialogElement>('#q2')!,
      flush: () => nextTick(),
      destroy: () => { app.unmount() },
    }
  },
  async mountNonModalDrawer(host) {
    const open = ref(true)
    const app = createApp(defineComponent({
      setup: () => () => h(Drawer, { open: open.value, nonModal: true, 'onUpdate:open': (v: boolean | undefined) => { open.value = !!v } }, () => [
        h(DrawerHeader, () => 'Inspector'),
        h(DrawerBody, () => 'Details'),
      ]),
    }))
    app.mount(host)
    await nextTick()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.drawer')!,
      flush: () => nextTick(),
      destroy: () => { app.unmount() },
    }
  },
  async mountEnhancedModal(host) {
    const open = ref(true)
    const app = createApp(defineComponent({
      setup: () => () => h(Modal, { open: open.value, movable: true, fullScreenOnMobile: true, 'onUpdate:open': (v: boolean | undefined) => { open.value = !!v } }, () => [
        h(ModalHeader, () => 'Window'),
        h(ModalBody, () => 'Body'),
      ]),
    }))
    app.mount(host)
    await nextTick()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.modal')!,
      header: () => host.querySelector<HTMLElement>('.modal-header')!,
      flush: () => nextTick(),
      destroy: () => { app.unmount() },
    }
  },
})
