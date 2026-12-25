import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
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

function mountSolid<TProps>(host: HTMLElement, renderEl: (props: () => TProps) => JSX.Element, initial: TProps) {
  const [props, setProps] = createSignal(initial)
  const dispose = render(() => renderEl(props), host)
  flush()
  return {
    update: (next: TProps) => { setProps(() => next); flush() },
    flush: () => { flush() },
    destroy: () => { dispose() },
  }
}

overlaysContract('Solid', {
  confirmPopover: (host, props) => mountSolid(host, p => <ConfirmPopover {...p()}><button type="button">Delete</button></ConfirmPopover>, props),
  selectionBar: (host, props) => mountSolid(host, p => <SelectionBar {...p()} />, props),
  unsavedChangesBar: (host, props) => mountSolid(host, p => <UnsavedChangesBar {...p()} />, props),
  connectionBar: (host, props) => mountSolid(host, p => <ConnectionBar {...p()} />, props),
  shortcutSheet: (host, props) => mountSolid(host, p => <ShortcutSheet {...p()} />, props),
  sessionWarning: (host, props) => mountSolid(host, p => <SessionWarning {...p()} />, props),
  cookieConsent: (host, props) => mountSolid(host, p => <CookieConsent {...p()} />, props),
  notificationCenter: (host, props) => mountSolid(host, p => <NotificationCenter {...p()} />, props),
  swipeActions: (host, props) => mountSolid(host, p => <SwipeActions {...p()}><span>Row</span></SwipeActions>, props),
  pullToRefresh: (host, props) => mountSolid(host, p => <PullToRefresh {...p()}><p>Items</p></PullToRefresh>, props),
})
