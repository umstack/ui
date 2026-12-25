import { flushSync, mount, tick, unmount } from 'svelte'
import OverlayLifecycleHarness from './OverlayLifecycleHarness.svelte'
import { overlayLifecycleContract } from '../../core/test-support/overlay-lifecycle-contract.js'

overlayLifecycleContract('Svelte', {
  async mountNested(host) {
    const app = mount(OverlayLifecycleHarness, { target: host, props: { mode: 'nested' } })
    flushSync()
    return {
      openOuter: () => { app.setOuterOpen(true); flushSync() },
      openInner: () => { app.setInnerOpen(true); flushSync() },
      outerDialog: () => host.querySelectorAll<HTMLDialogElement>('dialog.modal')[0]!,
      innerDialog: () => host.querySelectorAll<HTMLDialogElement>('dialog.modal')[1]!,
      innerTrigger: () => host.querySelector<HTMLElement>('#inner-trigger')!,
      flush: async () => { flushSync(); await tick() },
      destroy: async () => { await unmount(app) },
    }
  },
  async mountQueued(host, queue) {
    const app = mount(OverlayLifecycleHarness, { target: host, props: { mode: 'queued', queue } })
    flushSync()
    return {
      openFirst: () => { app.setOuterOpen(true); flushSync() },
      openSecond: () => { app.setInnerOpen(true); flushSync() },
      closeFirst: () => { app.setOuterOpen(false); flushSync() },
      unmountFirst: () => { app.setShowFirst(false); flushSync() },
      firstDialog: () => host.querySelector<HTMLDialogElement>('dialog[aria-label="First"]'),
      secondDialog: () => host.querySelector<HTMLDialogElement>('dialog[aria-label="Second"]')!,
      flush: async () => { flushSync(); await tick() },
      destroy: async () => { await unmount(app) },
    }
  },
  async mountNonModalDrawer(host) {
    const app = mount(OverlayLifecycleHarness, { target: host, props: { mode: 'non-modal', initialOuterOpen: true } })
    flushSync()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.drawer')!,
      flush: async () => { flushSync(); await tick() },
      destroy: async () => { await unmount(app) },
    }
  },
  async mountEnhancedModal(host) {
    const app = mount(OverlayLifecycleHarness, { target: host, props: { mode: 'enhanced', initialOuterOpen: true } })
    flushSync()
    return {
      dialog: () => host.querySelector<HTMLDialogElement>('dialog.modal')!,
      header: () => host.querySelector<HTMLElement>('.modal-header')!,
      flush: async () => { flushSync(); await tick() },
      destroy: async () => { await unmount(app) },
    }
  },
})
