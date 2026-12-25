import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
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

function mountReact<TProps>(host: HTMLElement, renderEl: (props: TProps) => React.ReactNode, initial: TProps) {
  const root = createRoot(host)
  const draw = (next: TProps) => flushSync(() => root.render(<StrictMode>{renderEl(next)}</StrictMode>))
  draw(initial)
  return {
    update: draw,
    flush: () => Promise.resolve(),
    destroy: () => flushSync(() => root.unmount()),
  }
}

overlaysContract('React', {
  confirmPopover: (host, props) => mountReact(host, p => <ConfirmPopover {...p}><button type="button">Delete</button></ConfirmPopover>, props),
  selectionBar: (host, props) => mountReact(host, p => <SelectionBar {...p} />, props),
  unsavedChangesBar: (host, props) => mountReact(host, p => <UnsavedChangesBar {...p} />, props),
  connectionBar: (host, props) => mountReact(host, p => <ConnectionBar {...p} />, props),
  shortcutSheet: (host, props) => mountReact(host, p => <ShortcutSheet {...p} />, props),
  sessionWarning: (host, props) => mountReact(host, p => <SessionWarning {...p} />, props),
  cookieConsent: (host, props) => mountReact(host, p => <CookieConsent {...p} />, props),
  notificationCenter: (host, props) => mountReact(host, p => <NotificationCenter {...p} />, props),
  swipeActions: (host, props) => mountReact(host, p => <SwipeActions {...p}><span>Row</span></SwipeActions>, props),
  pullToRefresh: (host, props) => mountReact(host, p => <PullToRefresh {...p}><p>Items</p></PullToRefresh>, props),
})

it('server-renders all 10 overlay components without touching window or document', () => {
  const html = renderToString(
    <>
      <ConfirmPopover><button type="button">Delete</button></ConfirmPopover>
      <SelectionBar count={2} />
      <UnsavedChangesBar dirty />
      <ConnectionBar />
      <ShortcutSheet groups={[]} />
      <SessionWarning open={false} remainingSeconds={30} />
      <CookieConsent defaultOpen={false} />
      <NotificationCenter items={[]} />
      <SwipeActions><span>Row</span></SwipeActions>
      <PullToRefresh><p>Feed</p></PullToRefresh>
    </>,
  )
  expect(html).toContain('confirm-popover-root')
  expect(html).toContain('selection-bar')
  expect(html).toContain('unsaved-changes-bar')
  expect(html).toContain('connection-bar')
  expect(html).toContain('notification-center')
  expect(html).toContain('swipe-actions')
  expect(html).toContain('pull-to-refresh')
})
