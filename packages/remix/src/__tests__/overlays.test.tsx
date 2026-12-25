import { createRangeRoot, createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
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
} from '../index.js'
import { overlaysContract } from '../../../core/test-support/overlays-contract.js'
import { expectServerOverlays, serverOverlays } from '../../../core/test-support/overlays-server-contract.js'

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
  confirmPopover: (host, props) => mountRemix(host, p => <ConfirmPopover {...p}><button type="button">Видалити</button></ConfirmPopover>, props),
  selectionBar: (host, props) => mountRemix(host, p => <SelectionBar {...p} />, props),
  unsavedChangesBar: (host, props) => mountRemix(host, p => <UnsavedChangesBar {...p} />, props),
  connectionBar: (host, props) => mountRemix(host, p => <ConnectionBar {...p} />, props),
  shortcutSheet: (host, props) => mountRemix(host, p => <ShortcutSheet {...p} />, props),
  sessionWarning: (host, props) => mountRemix(host, p => <SessionWarning {...p} />, props),
  cookieConsent: (host, props) => mountRemix(host, p => <CookieConsent {...p} />, props),
  notificationCenter: (host, props) => mountRemix(host, p => <NotificationCenter {...p} />, props),
  swipeActions: (host, props) => mountRemix(host, p => <SwipeActions {...p}><span>Лист</span></SwipeActions>, props),
  pullToRefresh: (host, props) => mountRemix(host, p => <PullToRefresh {...p}><p>Записи</p></PullToRefresh>, props),
})

it('renders the parts on the server and takes the same elements over without a difference', async () => {
  const page = () => (
    <div>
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
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = `<!--start-->${await renderToString(page())}<!--end-->`
  document.body.append(container)
  const expectSameElements = expectServerOverlays(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = createRangeRoot([container.firstChild!, container.lastChild!])
  root.render(page())
  root.flush()
  expectSameElements()
  root.render(page())
  root.flush()
  expectSameElements()
  expect(error).not.toHaveBeenCalled()
  expect(warn).not.toHaveBeenCalled()
  root.dispose()
  container.remove()
  error.mockRestore()
  warn.mockRestore()
})
