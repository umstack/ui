import '@angular/compiler'
import { createComponent, inputBinding, signal, twoWayBinding } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { UmDrawer } from '../dist/drawer.js'
import { UmModal } from '../dist/modal.js'
import { overlayLifecycleContract } from '../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('Angular', {
  async mountNested(host) {
    const app = await createApplication()
    const outerOpen = signal(false)
    const innerOpen = signal(false)
    const outerHost = document.createElement('div')
    const innerHost = document.createElement('div')
    host.append(outerHost, innerHost)

    const outerHeader = document.createElement('header')
    outerHeader.className = 'modal-header'
    outerHeader.textContent = 'Outer'
    const outerBody = document.createElement('div')
    outerBody.className = 'modal-body'
    outerBody.innerHTML = '<button id="inner-trigger" type="button">Open inner</button>'

    const innerHeader = document.createElement('header')
    innerHeader.className = 'modal-header'
    innerHeader.textContent = 'Inner'

    const outerRef = createComponent(UmModal, {
      environmentInjector: app.injector,
      hostElement: outerHost,
      projectableNodes: [[outerHeader, outerBody]],
      bindings: [twoWayBinding('open', outerOpen)],
    })
    const innerRef = createComponent(UmModal, {
      environmentInjector: app.injector,
      hostElement: innerHost,
      projectableNodes: [[innerHeader]],
      bindings: [twoWayBinding('open', innerOpen)],
    })
    app.attachView(outerRef.hostView)
    app.attachView(innerRef.hostView)
    app.tick()

    return {
      openOuter: () => { outerOpen.set(true); app.tick() },
      openInner: () => { innerOpen.set(true); app.tick() },
      outerDialog: () => outerHost.querySelector<HTMLDialogElement>('dialog')!,
      innerDialog: () => innerHost.querySelector<HTMLDialogElement>('dialog')!,
      innerTrigger: () => outerHost.querySelector<HTMLElement>('#inner-trigger')!,
      flush: () => { app.tick() },
      destroy: () => { app.destroy() },
    }
  },
  async mountQueued(host, queue) {
    const app = await createApplication()
    const firstOpen = signal(false)
    const secondOpen = signal(false)
    const firstHost = document.createElement('div')
    const secondHost = document.createElement('div')
    host.append(firstHost, secondHost)

    const h1 = document.createElement('header')
    h1.className = 'modal-header'
    h1.textContent = 'First'
    const h2 = document.createElement('header')
    h2.className = 'modal-header'
    h2.textContent = 'Second'

    const firstRef = createComponent(UmModal, {
      environmentInjector: app.injector,
      hostElement: firstHost,
      projectableNodes: [[h1]],
      bindings: [twoWayBinding('open', firstOpen), inputBinding('queue', () => queue)],
    })
    const secondRef = createComponent(UmModal, {
      environmentInjector: app.injector,
      hostElement: secondHost,
      projectableNodes: [[h2]],
      bindings: [twoWayBinding('open', secondOpen), inputBinding('queue', () => queue)],
    })
    app.attachView(firstRef.hostView)
    app.attachView(secondRef.hostView)
    app.tick()

    let firstDestroyed = false
    return {
      openFirst: () => { firstOpen.set(true); app.tick() },
      openSecond: () => { secondOpen.set(true); app.tick() },
      closeFirst: () => { firstOpen.set(false); app.tick() },
      unmountFirst: () => { firstDestroyed = true; firstRef.destroy(); app.tick() },
      firstDialog: () => firstDestroyed ? null : firstHost.querySelector<HTMLDialogElement>('dialog'),
      secondDialog: () => secondHost.querySelector<HTMLDialogElement>('dialog')!,
      flush: () => { app.tick() },
      destroy: () => { app.destroy() },
    }
  },
  async mountNonModalDrawer(host) {
    const app = await createApplication()
    const open = signal(true)
    const header = document.createElement('header')
    header.className = 'drawer-header'
    header.textContent = 'Inspector'
    const ref = createComponent(UmDrawer, {
      environmentInjector: app.injector,
      hostElement: host,
      projectableNodes: [[header]],
      bindings: [twoWayBinding('open', open), inputBinding('nonModal', () => true)],
    })
    app.attachView(ref.hostView)
    app.tick()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.drawer')!,
      flush: () => { app.tick() },
      destroy: () => { app.destroy() },
    }
  },
  async mountEnhancedModal(host) {
    const app = await createApplication()
    const open = signal(true)
    const header = document.createElement('header')
    header.className = 'modal-header'
    header.textContent = 'Window'
    const ref = createComponent(UmModal, {
      environmentInjector: app.injector,
      hostElement: host,
      projectableNodes: [[header]],
      bindings: [
        twoWayBinding('open', open),
        inputBinding('movable', () => true),
        inputBinding('fullScreenOnMobile', () => true),
      ],
    })
    app.attachView(ref.hostView)
    app.tick()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.modal')!,
      header: () => host.querySelector<HTMLElement>('.modal-header')!,
      flush: () => { app.tick() },
      destroy: () => { app.destroy() },
    }
  },
})
