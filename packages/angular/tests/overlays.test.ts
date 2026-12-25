import '@angular/compiler'
import { createComponent, inputBinding, outputBinding, provideZonelessChangeDetection, signal } from '@angular/core'
import type { Binding, Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { UmConfirmPopover } from '../dist/confirm-popover.js'
import { UmConnectionBar } from '../dist/connection-bar.js'
import { UmCookieConsent } from '../dist/cookie-consent.js'
import { UmNotificationCenter } from '../dist/notification-center.js'
import { UmPullToRefresh } from '../dist/pull-to-refresh.js'
import { UmSelectionBar } from '../dist/selection-bar.js'
import { UmSessionWarning } from '../dist/session-warning.js'
import { UmShortcutSheet } from '../dist/shortcut-sheet.js'
import { UmSwipeActions } from '../dist/swipe-actions.js'
import { UmUnsavedChangesBar } from '../dist/unsaved-changes-bar.js'
import type { CookieConsentChoice, SelectionBarAction, SwipeActionItem } from '@umstack/core'
import { overlaysContract } from '../../core/test-support/overlays-contract.js'

async function mountNg<T, TProps>(
  host: HTMLElement,
  component: Type<T>,
  initial: TProps,
  toBindings: (read: () => TProps) => Binding[],
  projectableNodes?: Node[][],
) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const props = signal(initial)
  const ref = createComponent(component, {
    environmentInjector: app.injector,
    hostElement: host,
    projectableNodes,
    bindings: toBindings(props),
  })
  app.attachView(ref.hostView)
  app.tick()
  return {
    update: (next: TProps) => { props.set(next); app.tick() },
    flush: async () => { app.tick(); await Promise.resolve(); app.tick() },
    destroy: () => { ref.destroy(); app.destroy() },
  }
}

overlaysContract('Angular', {
  confirmPopover: (host, props) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = 'Delete'
    return mountNg(host, UmConfirmPopover, props, p => [
      inputBinding('title', () => p().title),
      inputBinding('confirmLabel', () => p().confirmLabel),
      inputBinding('cancelLabel', () => p().cancelLabel),
      outputBinding('confirm', () => p().onConfirm?.()),
      outputBinding('cancel', () => p().onCancel?.()),
    ], [[btn]])
  },
  selectionBar: (host, props) => mountNg(host, UmSelectionBar, props, p => [
    inputBinding('count', () => p().count),
    inputBinding('total', () => p().total),
    inputBinding('actions', () => p().actions),
    outputBinding<{ id: string; action: SelectionBarAction }>('action', e => p().onAction?.(e.id, e.action)),
    outputBinding('clear', () => p().onClear?.()),
  ]),
  unsavedChangesBar: (host, props) => mountNg(host, UmUnsavedChangesBar, props, p => [
    inputBinding('dirty', () => p().dirty),
    inputBinding('error', () => p().error),
    outputBinding('save', () => p().onSave?.()),
    outputBinding('discard', () => p().onDiscard?.()),
  ]),
  connectionBar: (host, props) => mountNg(host, UmConnectionBar, props, p => [
    inputBinding('onlineDuration', () => p().onlineDuration),
    outputBinding('retry', () => p().onRetry?.()),
  ]),
  shortcutSheet: (host, props) => mountNg(host, UmShortcutSheet, props, p => [
    inputBinding('groups', () => p().groups),
  ]),
  sessionWarning: (host, props) => mountNg(host, UmSessionWarning, props, p => [
    inputBinding('open', () => p().open),
    inputBinding('remainingSeconds', () => p().remainingSeconds),
    outputBinding('extend', () => p().onExtend?.()),
    outputBinding('signOut', () => p().onSignOut?.()),
    outputBinding('expire', () => p().onExpire?.()),
  ]),
  cookieConsent: (host, props) => mountNg(host, UmCookieConsent, props, p => [
    inputBinding('defaultOpen', () => p().defaultOpen),
    outputBinding<{ preferences: Record<string, boolean>; choice: CookieConsentChoice }>('save', e => p().onSave?.(e.preferences, e.choice)),
  ]),
  notificationCenter: (host, props) => mountNg(host, UmNotificationCenter, props, p => [
    inputBinding('items', () => p().items),
    outputBinding('markAllRead', () => p().onMarkAllRead?.()),
  ]),
  swipeActions: (host, props) => {
    const span = document.createElement('span')
    span.textContent = 'Row'
    return mountNg(host, UmSwipeActions, props, p => [
      inputBinding('leadingActions', () => p().leadingActions),
      inputBinding('trailingActions', () => p().trailingActions),
      outputBinding<{ id: string; action: SwipeActionItem }>('action', e => p().onAction?.(e.id, e.action)),
    ], [[span]])
  },
  pullToRefresh: (host, props) => {
    const pNode = document.createElement('p')
    pNode.textContent = 'Items'
    return mountNg(host, UmPullToRefresh, props, p => [
      inputBinding('threshold', () => p().threshold),
      outputBinding('refresh', () => p().onRefresh?.()),
    ], [[pNode]])
  },
})
