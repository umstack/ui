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

function mountSolid<TProps extends object>(host: HTMLElement, renderEl: (props: () => TProps) => JSX.Element, initial: TProps) {
  let current = initial
  const [version, setVersion] = createSignal(0)
  const readProps = () => { version(); return current }
  const dispose = render(() => renderEl(readProps), host)
  flush()
  return {
    update: (next: TProps) => { current = next; setVersion(v => v + 1); flush() },
    flush: () => { flush() },
    destroy: () => { dispose() },
  }
}

overlaysContract('Solid', {
  confirmPopover: (host, props) => mountSolid(host, p => <ConfirmPopover {...p()}><button type="button">Видалити</button></ConfirmPopover>, props),
  selectionBar: (host, props) => mountSolid(host, p => <SelectionBar {...p()} />, props),
  unsavedChangesBar: (host, props) => mountSolid(host, p => <UnsavedChangesBar {...p()} />, props),
  connectionBar: (host, props) => mountSolid(host, p => <ConnectionBar {...p()} />, props),
  shortcutSheet: (host, props) => mountSolid(host, p => <ShortcutSheet {...p()} />, props),
  sessionWarning: (host, props) => mountSolid(host, p => <SessionWarning {...p()} />, props),
  cookieConsent: (host, props) => mountSolid(host, p => <CookieConsent {...p()} />, props),
  notificationCenter: (host, props) => mountSolid(host, p => <NotificationCenter {...p()} />, props),
  swipeActions: (host, props) => mountSolid(host, p => <SwipeActions {...p()}><span>Лист</span></SwipeActions>, props),
  pullToRefresh: (host, props) => mountSolid(host, p => <PullToRefresh {...p()}><p>Записи</p></PullToRefresh>, props),
})
