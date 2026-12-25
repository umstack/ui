import { createSignal, flush, Show } from 'solid-js'
import { render } from '@solidjs/web'
import { Drawer, DrawerBody, DrawerHeader, Modal, ModalBody, ModalHeader } from '../src/index.js'
import { overlayLifecycleContract } from '../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('Solid', {
  async mountNested(host) {
    const [outer, setOuter] = createSignal(false)
    const [inner, setInner] = createSignal(false)
    const dispose = render(() => (
      <>
        <Modal id="outer" open={outer()} onOpenChange={setOuter}>
          <ModalHeader>Outer</ModalHeader>
          <ModalBody><button id="inner-trigger" type="button">Open inner</button></ModalBody>
        </Modal>
        <Modal id="inner" open={inner()} onOpenChange={setInner}>
          <ModalHeader>Inner</ModalHeader>
          <ModalBody>Nested</ModalBody>
        </Modal>
      </>
    ), host)
    flush()
    return {
      openOuter: () => { setOuter(true); flush() },
      openInner: () => { setInner(true); flush() },
      outerDialog: () => host.querySelector<HTMLDialogElement>('#outer')!,
      innerDialog: () => host.querySelector<HTMLDialogElement>('#inner')!,
      innerTrigger: () => host.querySelector<HTMLElement>('#inner-trigger')!,
      flush: () => { flush() },
      destroy: () => { dispose() },
    }
  },
  async mountQueued(host, queue) {
    const [firstOpen, setFirstOpen] = createSignal(false)
    const [secondOpen, setSecondOpen] = createSignal(false)
    const [showFirst, setShowFirst] = createSignal(true)
    const dispose = render(() => (
      <>
        <Show when={showFirst()}>
          <Modal id="q1" open={firstOpen()} onOpenChange={setFirstOpen} queue={queue}>
            <ModalHeader>First</ModalHeader>
          </Modal>
        </Show>
        <Modal id="q2" open={secondOpen()} onOpenChange={setSecondOpen} queue={queue}>
          <ModalHeader>Second</ModalHeader>
        </Modal>
      </>
    ), host)
    flush()
    return {
      openFirst: () => { setFirstOpen(true); flush() },
      openSecond: () => { setSecondOpen(true); flush() },
      closeFirst: () => { setFirstOpen(false); flush() },
      unmountFirst: () => { setShowFirst(false); flush() },
      firstDialog: () => host.querySelector<HTMLDialogElement>('#q1'),
      secondDialog: () => host.querySelector<HTMLDialogElement>('#q2')!,
      flush: () => { flush() },
      destroy: () => { dispose() },
    }
  },
  async mountNonModalDrawer(host) {
    const [open, setOpen] = createSignal(true)
    const dispose = render(() => (
      <Drawer open={open()} onOpenChange={setOpen} nonModal>
        <DrawerHeader>Inspector</DrawerHeader>
        <DrawerBody>Details</DrawerBody>
      </Drawer>
    ), host)
    flush()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.drawer')!,
      flush: () => { flush() },
      destroy: () => { dispose() },
    }
  },
  async mountEnhancedModal(host) {
    const [open, setOpen] = createSignal(true)
    const dispose = render(() => (
      <Modal open={open()} onOpenChange={setOpen} movable fullScreenOnMobile>
        <ModalHeader>Window</ModalHeader>
        <ModalBody>Body</ModalBody>
      </Modal>
    ), host)
    flush()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.modal')!,
      header: () => host.querySelector<HTMLElement>('.modal-header')!,
      flush: () => { flush() },
      destroy: () => { dispose() },
    }
  },
})
