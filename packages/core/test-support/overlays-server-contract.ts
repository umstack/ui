import { expect } from 'vitest'

/** Options for one page with every overlay part, rendered on the server. Give the first one a button and the last two a `<p>`. */
export const serverOverlays = {
  confirmPopover: { title: 'Delete the group?' },
  selectionBar: { count: 2 },
  unsavedChangesBar: { dirty: true },
  connectionBar: {},
  shortcutSheet: { groups: [] },
  sessionWarning: { open: false, remainingSeconds: 30 },
  cookieConsent: { defaultOpen: false },
  notificationCenter: { items: [{ id: 'a', title: 'New comment' }] },
  swipeActions: { trailingActions: [{ id: 'delete', label: 'Delete' }] },
  pullToRefresh: {},
}

/**
 * Without its script the page shows what belongs to the application and nothing half-drawn. The returned check proves
 * that the script took those same elements over.
 */
export function expectServerOverlays(page: ParentNode): () => void {
  const own = [...page.querySelectorAll('.confirm-popover-trigger button, .swipe-actions-content p, .pull-to-refresh-content p')]
  expect(own.map(node => node.textContent)).toEqual(['Delete', 'Letter', 'Records'])
  const bars = [...page.querySelectorAll<HTMLElement>('.selection-bar, .unsaved-changes-bar, .connection-bar')]
  expect(bars.map(bar => [bar.hidden, bar.childElementCount])).toEqual([[true, 0], [true, 0], [true, 0]])
  expect(page.querySelector('dialog[open], .confirm-popover:not([hidden])')).toBeNull()
  return () => {
    expect([...page.querySelectorAll('.confirm-popover-trigger button, .swipe-actions-content p, .pull-to-refresh-content p')]).toEqual(own)
    expect(own.every(node => page.contains(node))).toBe(true)
    expect(bars.map(bar => [page.contains(bar), bar.hidden])).toEqual([[true, false], [true, false], [true, true]])
    for (const part of ['.confirm-popover', '.notification-center-trigger', '.shortcut-sheet', '.session-warning-stay', '.cookie-consent-accept', '.swipe-actions-menu-trigger', '.pull-to-refresh-button']) {
      expect(page.querySelectorAll(part), part).toHaveLength(1)
    }
    expect(page.querySelector('dialog[open]')).toBeNull()
  }
}
