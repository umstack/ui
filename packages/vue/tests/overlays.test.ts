import { createApp, createSSRApp, h, nextTick, shallowRef, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it, vi } from 'vitest'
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
import { expectServerOverlays, serverOverlays } from '../../core/test-support/overlays-server-contract.js'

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
  confirmPopover: (host, props) => mountVue(host, ConfirmPopover, props, () => h('button', { type: 'button' }, 'Видалити')),
  selectionBar: (host, props) => mountVue(host, SelectionBar, props),
  unsavedChangesBar: (host, props) => mountVue(host, UnsavedChangesBar, props),
  connectionBar: (host, props) => mountVue(host, ConnectionBar, props),
  shortcutSheet: (host, props) => mountVue(host, ShortcutSheet, props),
  sessionWarning: (host, props) => mountVue(host, SessionWarning, props),
  cookieConsent: (host, props) => mountVue(host, CookieConsent, props),
  notificationCenter: (host, props) => mountVue(host, NotificationCenter, props),
  swipeActions: (host, props) => mountVue(host, SwipeActions, props, () => h('span', 'Лист')),
  pullToRefresh: (host, props) => mountVue(host, PullToRefresh, props, () => h('p', 'Записи')),
})

it('renders the parts on the server and takes the same elements over without a difference', async () => {
  const page = {
    render: () => h('div', [
      h(ConfirmPopover, serverOverlays.confirmPopover, () => h('button', { type: 'button' }, 'Delete')),
      h(SelectionBar, serverOverlays.selectionBar),
      h(UnsavedChangesBar, serverOverlays.unsavedChangesBar),
      h(ConnectionBar, serverOverlays.connectionBar),
      h(ShortcutSheet, serverOverlays.shortcutSheet),
      h(SessionWarning, serverOverlays.sessionWarning),
      h(CookieConsent, serverOverlays.cookieConsent),
      h(NotificationCenter, serverOverlays.notificationCenter),
      h(SwipeActions, serverOverlays.swipeActions, () => h('p', 'Letter')),
      h(PullToRefresh, serverOverlays.pullToRefresh, () => h('p', 'Records')),
    ]),
  }
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = await renderToString(createSSRApp(page))
  const expectSameElements = expectServerOverlays(container)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = createSSRApp(page)
  app.mount(container)
  await nextTick()
  expect(warn).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expectSameElements()
  app.unmount()
  container.remove()
  warn.mockRestore()
  error.mockRestore()
})
