import { createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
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
} from '../index.js'
import { overlaysContract } from '../../../core/test-support/overlays-contract.js'

function mountRemix<TProps>(host: HTMLElement, renderEl: (props: TProps) => RemixNode, initial: TProps) {
  const root = createRoot(host)
  const draw = (next: TProps) => {
    root.render(renderEl(next))
    root.flush()
  }
  draw(initial)
  return {
    update: draw,
    flush: () => { root.flush() },
    destroy: () => { root.dispose() },
  }
}

overlaysContract('Remix', {
  confirmPopover: (host, props) => mountRemix(host, p => <ConfirmPopover {...p}><button type="button">Delete</button></ConfirmPopover>, props),
  selectionBar: (host, props) => mountRemix(host, p => <SelectionBar {...p} />, props),
  unsavedChangesBar: (host, props) => mountRemix(host, p => <UnsavedChangesBar {...p} />, props),
  connectionBar: (host, props) => mountRemix(host, p => <ConnectionBar {...p} />, props),
  shortcutSheet: (host, props) => mountRemix(host, p => <ShortcutSheet {...p} />, props),
  sessionWarning: (host, props) => mountRemix(host, p => <SessionWarning {...p} />, props),
  cookieConsent: (host, props) => mountRemix(host, p => <CookieConsent {...p} />, props),
  notificationCenter: (host, props) => mountRemix(host, p => <NotificationCenter {...p} />, props),
  swipeActions: (host, props) => mountRemix(host, p => <SwipeActions {...p}><span>Row</span></SwipeActions>, props),
  pullToRefresh: (host, props) => mountRemix(host, p => <PullToRefresh {...p}><p>Items</p></PullToRefresh>, props),
})
