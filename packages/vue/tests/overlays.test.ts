import { createApp, h, nextTick, shallowRef, type Component } from 'vue'
import {
  ConfirmPopover,
  ConnectionBar,
  CookieConsent,
  NotificationCenter,
  PullToRefresh,
  SelectionBar,
  SessionWarning,
  ShortcutSheet,
  SwipeActions,
  UnsavedChangesBar,
} from '../src/index.js'
import { overlaysContract } from '../../core/test-support/overlays-contract.js'

function mountVue<TProps extends object>(host: HTMLElement, comp: Component, initial: TProps, children?: () => unknown) {
  const props = shallowRef(initial)
  const app = createApp({
    render: () => h(comp, props.value as Record<string, unknown>, children ? { default: children } : undefined),
  })
  app.mount(host)
  return {
    update: async (next: TProps) => { props.value = next; await nextTick() },
    flush: async () => { await nextTick(); await nextTick() },
    destroy: () => { app.unmount() },
  }
}

overlaysContract('Vue', {
  confirmPopover: (host, props) => mountVue(host, ConfirmPopover, props, () => h('button', { type: 'button' }, 'Delete')),
  selectionBar: (host, props) => mountVue(host, SelectionBar, props),
  unsavedChangesBar: (host, props) => mountVue(host, UnsavedChangesBar, props),
  connectionBar: (host, props) => mountVue(host, ConnectionBar, props),
  shortcutSheet: (host, props) => mountVue(host, ShortcutSheet, props),
  sessionWarning: (host, props) => mountVue(host, SessionWarning, props),
  cookieConsent: (host, props) => mountVue(host, CookieConsent, props),
  notificationCenter: (host, props) => mountVue(host, NotificationCenter, props),
  swipeActions: (host, props) => mountVue(host, SwipeActions, props, () => h('span', 'Row')),
  pullToRefresh: (host, props) => mountVue(host, PullToRefresh, props, () => h('p', 'Items')),
})
