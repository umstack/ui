import '../register.js'
import type { UmModal } from '../elements/um-modal.js'
import { overlayLifecycleContract } from '../../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('Web', {
  async mountNested(host) {
    host.innerHTML = `
      <um-modal id="outer">
        <um-modal-header>Outer</um-modal-header>
        <um-modal-body><button id="inner-trigger" type="button">Open inner</button></um-modal-body>
      </um-modal>
      <um-modal id="inner">
        <um-modal-header>Inner</um-modal-header>
        <um-modal-body><p>Nested content</p></um-modal-body>
      </um-modal>
    `
    const outer = host.querySelector<UmModal>('#outer')!
    const inner = host.querySelector<UmModal>('#inner')!
    return {
      openOuter() { outer.open = true },
      openInner() { inner.open = true },
      outerDialog: () => outer.querySelector('dialog')!,
      innerDialog: () => inner.querySelector('dialog')!,
      innerTrigger: () => host.querySelector<HTMLElement>('#inner-trigger')!,
      flush: () => Promise.resolve(),
      destroy() { host.replaceChildren() },
    }
  },
  async mountQueued(host, queue) {
    host.innerHTML = `
      <um-modal id="q1"><um-modal-header>First</um-modal-header></um-modal>
      <um-modal id="q2"><um-modal-header>Second</um-modal-header></um-modal>
    `
    const first = host.querySelector<UmModal>('#q1')!
    const second = host.querySelector<UmModal>('#q2')!
    first.queue = queue
    second.queue = queue
    return {
      openFirst() { first.open = true },
      openSecond() { second.open = true },
      closeFirst() { first.open = false },
      unmountFirst() { first.remove() },
      firstDialog: () => first.isConnected ? first.querySelector('dialog') : null,
      secondDialog: () => second.querySelector('dialog')!,
      flush: () => Promise.resolve(),
      destroy() { host.replaceChildren() },
    }
  },
  async mountNonModalDrawer(host) {
    host.innerHTML = '<um-drawer open non-modal><um-drawer-header>Inspector</um-drawer-header><um-drawer-body>Details</um-drawer-body></um-drawer>'
    return {
      dialog: () => host.querySelector('um-drawer dialog')!,
      flush: () => Promise.resolve(),
      destroy() { host.replaceChildren() },
    }
  },
  async mountEnhancedModal(host) {
    host.innerHTML = '<um-modal open movable full-screen-on-mobile><um-modal-header>Window</um-modal-header><um-modal-body>Body</um-modal-body></um-modal>'
    return {
      dialog: () => host.querySelector('um-modal dialog')!,
      header: () => host.querySelector<HTMLElement>('um-modal .modal-header')!,
      flush: () => Promise.resolve(),
      destroy() { host.replaceChildren() },
    }
  },
})
