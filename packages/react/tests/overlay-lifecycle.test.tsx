import { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Drawer, DrawerBody, DrawerHeader, Modal, ModalBody, ModalHeader } from '../src/index.js'
import { overlayLifecycleContract } from '../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('React', {
  async mountNested(host) {
    const root = createRoot(host)
    let setOuter!: (open: boolean) => void
    let setInner!: (open: boolean) => void
    function App() {
      const [outer, _setOuter] = useState(false)
      const [inner, _setInner] = useState(false)
      setOuter = _setOuter
      setInner = _setInner
      return (
        <>
          <Modal id="outer" open={outer} onOpenChange={_setOuter}>
            <ModalHeader>Outer</ModalHeader>
            <ModalBody><button id="inner-trigger" type="button">Open inner</button></ModalBody>
          </Modal>
          <Modal id="inner" open={inner} onOpenChange={_setInner}>
            <ModalHeader>Inner</ModalHeader>
            <ModalBody>Nested</ModalBody>
          </Modal>
        </>
      )
    }
    flushSync(() => root.render(<App />))
    return {
      openOuter: () => flushSync(() => setOuter(true)),
      openInner: () => flushSync(() => setInner(true)),
      outerDialog: () => host.querySelector<HTMLDialogElement>('#outer')!,
      innerDialog: () => host.querySelector<HTMLDialogElement>('#inner')!,
      innerTrigger: () => host.querySelector<HTMLElement>('#inner-trigger')!,
      flush: () => Promise.resolve(),
      destroy: () => flushSync(() => root.unmount()),
    }
  },
  async mountQueued(host, queue) {
    const root = createRoot(host)
    let setFirstOpen!: (open: boolean) => void
    let setSecondOpen!: (open: boolean) => void
    let setShowFirst!: (show: boolean) => void
    function App() {
      const [firstOpen, _setFirstOpen] = useState(false)
      const [secondOpen, _setSecondOpen] = useState(false)
      const [showFirst, _setShowFirst] = useState(true)
      setFirstOpen = _setFirstOpen
      setSecondOpen = _setSecondOpen
      setShowFirst = _setShowFirst
      return (
        <>
          {showFirst && (
            <Modal id="q1" open={firstOpen} onOpenChange={_setFirstOpen} queue={queue}>
              <ModalHeader>First</ModalHeader>
            </Modal>
          )}
          <Modal id="q2" open={secondOpen} onOpenChange={_setSecondOpen} queue={queue}>
            <ModalHeader>Second</ModalHeader>
          </Modal>
        </>
      )
    }
    flushSync(() => root.render(<App />))
    return {
      openFirst: () => flushSync(() => setFirstOpen(true)),
      openSecond: () => flushSync(() => setSecondOpen(true)),
      closeFirst: () => flushSync(() => setFirstOpen(false)),
      unmountFirst: () => flushSync(() => setShowFirst(false)),
      firstDialog: () => host.querySelector<HTMLDialogElement>('#q1'),
      secondDialog: () => host.querySelector<HTMLDialogElement>('#q2')!,
      flush: () => Promise.resolve(),
      destroy: () => flushSync(() => root.unmount()),
    }
  },
  async mountNonModalDrawer(host) {
    const root = createRoot(host)
    function App() {
      const [open, setOpen] = useState(true)
      return (
        <Drawer open={open} onOpenChange={setOpen} nonModal>
          <DrawerHeader>Inspector</DrawerHeader>
          <DrawerBody>Details</DrawerBody>
        </Drawer>
      )
    }
    flushSync(() => root.render(<App />))
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.drawer')!,
      flush: () => Promise.resolve(),
      destroy: () => flushSync(() => root.unmount()),
    }
  },
  async mountEnhancedModal(host) {
    const root = createRoot(host)
    function App() {
      const [open, setOpen] = useState(true)
      return (
        <Modal open={open} onOpenChange={setOpen} movable fullScreenOnMobile>
          <ModalHeader>Window</ModalHeader>
          <ModalBody>Body</ModalBody>
        </Modal>
      )
    }
    flushSync(() => root.render(<App />))
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.modal')!,
      header: () => host.querySelector<HTMLElement>('.modal-header')!,
      flush: () => Promise.resolve(),
      destroy: () => flushSync(() => root.unmount()),
    }
  },
})
