import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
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
  confirmPopover: (host, props) => mountReact(host, p => <ConfirmPopover {...p}><button type="button">Видалити</button></ConfirmPopover>, props),
  selectionBar: (host, props) => mountReact(host, p => <SelectionBar {...p} />, props),
  unsavedChangesBar: (host, props) => mountReact(host, p => <UnsavedChangesBar {...p} />, props),
  connectionBar: (host, props) => mountReact(host, p => <ConnectionBar {...p} />, props),
  shortcutSheet: (host, props) => mountReact(host, p => <ShortcutSheet {...p} />, props),
  sessionWarning: (host, props) => mountReact(host, p => <SessionWarning {...p} />, props),
  cookieConsent: (host, props) => mountReact(host, p => <CookieConsent {...p} />, props),
  notificationCenter: (host, props) => mountReact(host, p => <NotificationCenter {...p} />, props),
  swipeActions: (host, props) => mountReact(host, p => <SwipeActions {...p}><span>Лист</span></SwipeActions>, props),
  pullToRefresh: (host, props) => mountReact(host, p => <PullToRefresh {...p}><p>Записи</p></PullToRefresh>, props),
})

it('renders the parts on the server and takes the same elements over without a difference', () => {
  const page = (
    <StrictMode>
      <ConfirmPopover {...serverOverlays.confirmPopover}><button type="button">Delete</button></ConfirmPopover>
      <SelectionBar {...serverOverlays.selectionBar} />
      <UnsavedChangesBar {...serverOverlays.unsavedChangesBar} />
      <ConnectionBar {...serverOverlays.connectionBar} />
      <ShortcutSheet {...serverOverlays.shortcutSheet} />
      <SessionWarning {...serverOverlays.sessionWarning} />
      <CookieConsent {...serverOverlays.cookieConsent} />
      <NotificationCenter {...serverOverlays.notificationCenter} />
      <SwipeActions {...serverOverlays.swipeActions}><p>Letter</p></SwipeActions>
      <PullToRefresh {...serverOverlays.pullToRefresh}><p>Records</p></PullToRefresh>
    </StrictMode>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(page)
  document.body.append(container)
  const expectSameElements = expectServerOverlays(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  flushSync(() => { root = hydrateRoot(container, page) })
  expect(error).not.toHaveBeenCalled()
  expectSameElements()
  flushSync(() => root.unmount())
  container.remove()
  error.mockRestore()
})
