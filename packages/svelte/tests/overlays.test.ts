import { flushSync, mount, tick, unmount } from 'svelte'
import OverlaysHarness from './OverlaysHarness.svelte'
import { overlaysContract } from '../../core/test-support/overlays-contract.js'

function mountSvelte<TProps extends object>(host: HTMLElement, kind: string, initial: TProps) {
  const app = mount(OverlaysHarness, {
    target: host,
    props: { kind, initial: initial as Record<string, unknown> },
  })
  flushSync()
  return {
    update: async (next: TProps) => { app.update(next as Record<string, unknown>); flushSync(); await tick() },
    flush: async () => { flushSync(); await tick() },
    destroy: async () => { await unmount(app) },
  }
}

overlaysContract('Svelte', {
  confirmPopover: (host, props) => mountSvelte(host, 'confirmPopover', props),
  selectionBar: (host, props) => mountSvelte(host, 'selectionBar', props),
  unsavedChangesBar: (host, props) => mountSvelte(host, 'unsavedChangesBar', props),
  connectionBar: (host, props) => mountSvelte(host, 'connectionBar', props),
  shortcutSheet: (host, props) => mountSvelte(host, 'shortcutSheet', props),
  sessionWarning: (host, props) => mountSvelte(host, 'sessionWarning', props),
  cookieConsent: (host, props) => mountSvelte(host, 'cookieConsent', props),
  notificationCenter: (host, props) => mountSvelte(host, 'notificationCenter', props),
  swipeActions: (host, props) => mountSvelte(host, 'swipeActions', props),
  pullToRefresh: (host, props) => mountSvelte(host, 'pullToRefresh', props),
})
