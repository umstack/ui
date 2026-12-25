import { createRoot } from '@remix-run/component'
import { Drawer, DrawerBody, DrawerHeader, Modal, ModalBody, ModalHeader } from '../index.js'
import { overlayLifecycleContract } from '../../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('Remix', {
  async mountNested(host) {
    const root = createRoot(host)
    let outerOpen = false
    let innerOpen = false
    const render = () => {
      root.render(
        <div>
          <Modal id="outer" open={outerOpen} onOpenChange={open => { outerOpen = open; render() }}>
            <ModalHeader>Outer</ModalHeader>
            <ModalBody><button id="inner-trigger" type="button">Open inner</button></ModalBody>
          </Modal>
          <Modal id="inner" open={innerOpen} onOpenChange={open => { innerOpen = open; render() }}>
            <ModalHeader>Inner</ModalHeader>
            <ModalBody>Nested</ModalBody>
          </Modal>
        </div>,
      )
      root.flush()
    }
    render()
    return {
      openOuter: () => { outerOpen = true; render() },
      openInner: () => { innerOpen = true; render() },
      outerDialog: () => host.querySelector<HTMLDialogElement>('#outer')!,
      innerDialog: () => host.querySelector<HTMLDialogElement>('#inner')!,
      innerTrigger: () => host.querySelector<HTMLElement>('#inner-trigger')!,
      flush: () => { root.flush() },
      destroy: () => { root.dispose() },
    }
  },
  async mountQueued(host, queue) {
    const root = createRoot(host)
    let firstOpen = false
    let secondOpen = false
    let showFirst = true
    const render = () => {
      root.render(
        <div>
          {showFirst ? (
            <Modal id="q1" open={firstOpen} queue={queue} onOpenChange={open => { firstOpen = open; render() }}>
              <ModalHeader>First</ModalHeader>
            </Modal>
          ) : null}
          <Modal id="q2" open={secondOpen} queue={queue} onOpenChange={open => { secondOpen = open; render() }}>
            <ModalHeader>Second</ModalHeader>
          </Modal>
        </div>,
      )
      root.flush()
    }
    render()
    return {
      openFirst: () => { firstOpen = true; render() },
      openSecond: () => { secondOpen = true; render() },
      closeFirst: () => { firstOpen = false; render() },
      unmountFirst: () => { showFirst = false; render() },
      firstDialog: () => host.querySelector<HTMLDialogElement>('#q1'),
      secondDialog: () => host.querySelector<HTMLDialogElement>('#q2')!,
      flush: () => { root.flush() },
      destroy: () => { root.dispose() },
    }
  },
  async mountNonModalDrawer(host) {
    const root = createRoot(host)
    let open = true
    const render = () => {
      root.render(
        <Drawer open={open} nonModal onOpenChange={next => { open = next; render() }}>
          <DrawerHeader>Inspector</DrawerHeader>
          <DrawerBody>Details</DrawerBody>
        </Drawer>,
      )
      root.flush()
    }
    render()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.drawer')!,
      flush: () => { root.flush() },
      destroy: () => { root.dispose() },
    }
  },
  async mountEnhancedModal(host) {
    const root = createRoot(host)
    let open = true
    const render = () => {
      root.render(
        <Modal open={open} movable fullScreenOnMobile onOpenChange={next => { open = next; render() }}>
          <ModalHeader>Window</ModalHeader>
          <ModalBody>Body</ModalBody>
        </Modal>,
      )
      root.flush()
    }
    render()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.modal')!,
      header: () => host.querySelector<HTMLElement>('.modal-header')!,
      flush: () => { root.flush() },
      destroy: () => { root.dispose() },
    }
  },
})
