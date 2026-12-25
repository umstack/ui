import { createRoot, on } from '@remix-run/component'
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
} from '@umstack/remix'
import type { NotificationItem, ShortcutGroup, SwipeActionItem } from '@umstack/core'

export type OverlayDemoKind =
  | 'confirm-popover'
  | 'selection-bar'
  | 'unsaved-changes-bar'
  | 'connection-bar'
  | 'shortcut-sheet'
  | 'session-warning'
  | 'cookie-consent'
  | 'notification-center'
  | 'swipe-actions'
  | 'pull-to-refresh'

export const sampleNotifications: NotificationItem[] = [
  { id: 'n1', title: 'Gradebook updated', description: 'Olena Koval posted Week 3 grades.', timestamp: '2m ago', group: 'Today', read: false },
  { id: 'n2', title: 'New student joined', description: 'Taras Shevchenko enrolled in Algebra.', timestamp: '18m ago', group: 'Today', read: false },
  { id: 'n3', title: 'Syllabus approved', description: 'Department approved Fall 2026 plan.', timestamp: 'Yesterday', group: 'Earlier', read: true },
]

export const sampleShortcuts: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { keys: 'mod+k', label: 'Open command palette', description: 'Search actions and pages' },
      { keys: '?', label: 'Keyboard shortcuts', description: 'Show this reference sheet' },
    ],
  },
  {
    title: 'Editing',
    items: [
      { keys: 'mod+s', label: 'Save draft' },
      { keys: 'escape', label: 'Close active overlay' },
    ],
  },
]

export const sampleSwipeLeading: SwipeActionItem[] = [
  { id: 'pin', label: 'Pin', color: 'primary' },
]
export const sampleSwipeTrailing: SwipeActionItem[] = [
  { id: 'archive', label: 'Archive', color: 'warning' },
  { id: 'delete', label: 'Delete', destructive: true },
]

export function mountRemixOverlayDemo(container: HTMLElement, kind: OverlayDemoKind): () => void {
  const root = createRoot(container)
  let status = ''
  let count = 2
  let dirty = true
  let connStatus: 'online' | 'offline' | 'reconnecting' = 'offline'
  let sessionOpen = false
  let cookieOpen = false
  let items = sampleNotifications.map(i => ({ ...i }))
  let refreshes = 0

  const render = () => {
    switch (kind) {
      case 'confirm-popover':
        root.render(
          <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
            <ConfirmPopover
              title="Delete course draft?"
              description="Draft changes cannot be recovered."
              confirmLabel="Delete"
              cancelLabel="Keep"
              onConfirm={() => { status = 'Confirmed deletion'; render() }}
              onCancel={() => { status = 'Cancelled'; render() }}
            >
              <button type="button" class="showcase__trigger">Delete draft (Remix)</button>
            </ConfirmPopover>
            <output aria-live="polite">{status || 'Click button to confirm'}</output>
          </div>,
        )
        break
      case 'selection-bar':
        root.render(
          <div style="display:grid;gap:0.75rem">
            <div style="display:flex;gap:0.5rem">
              <button type="button" class="showcase__trigger" mix={[on('click', () => { count = count === 0 ? 3 : count + 1; render() })]}>Select row ({count})</button>
            </div>
            <SelectionBar
              count={count}
              total={10}
              placement="inline"
              actions={[{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' }]}
              onAction={id => { status = `Action: ${id}`; render() }}
              onSelectAll={() => { count = 10; status = 'Selected all 10'; render() }}
              onClear={() => { count = 0; status = 'Cleared selection'; render() }}
            />
            <output aria-live="polite">{status || `${count} rows selected`}</output>
          </div>,
        )
        break
      case 'unsaved-changes-bar':
        root.render(
          <div style="display:grid;gap:0.75rem">
            <button type="button" class="showcase__trigger" mix={[on('click', () => { dirty = true; status = 'Edited draft'; render() })]}>Mark dirty</button>
            <UnsavedChangesBar
              dirty={dirty}
              placement="inline"
              onSave={() => { dirty = false; status = 'Saved changes'; render() }}
              onDiscard={() => { dirty = false; status = 'Discarded changes'; render() }}
            />
            <output aria-live="polite">{status || (dirty ? 'Unsaved edits pending' : 'Clean')}</output>
          </div>,
        )
        break
      case 'connection-bar':
        root.render(
          <div style="display:grid;gap:0.75rem">
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
              <button type="button" class="showcase__trigger" mix={[on('click', () => { connStatus = 'offline'; render() })]}>Offline</button>
              <button type="button" class="showcase__trigger" mix={[on('click', () => { connStatus = 'reconnecting'; render() })]}>Reconnecting</button>
              <button type="button" class="showcase__trigger" mix={[on('click', () => { connStatus = 'online'; render() })]}>Online</button>
            </div>
            <ConnectionBar status={connStatus} placement="inline" onRetry={() => { connStatus = 'reconnecting'; status = 'Retrying…'; render() }} />
            <output aria-live="polite">{status || `Status: ${connStatus}`}</output>
          </div>,
        )
        break
      case 'shortcut-sheet':
        root.render(
          <div style="display:flex;gap:0.75rem;align-items:center">
            <button type="button" class="showcase__trigger" mix={[on('click', () => { sessionOpen = true; render() })]}>Open shortcuts (Remix)</button>
            <ShortcutSheet groups={sampleShortcuts} hotkey={false} open={sessionOpen} onOpenChange={open => { sessionOpen = open; render() }} />
          </div>,
        )
        break
      case 'session-warning':
        root.render(
          <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
            <button type="button" class="showcase__trigger" mix={[on('click', () => { sessionOpen = true; render() })]}>Preview session warning (Remix)</button>
            <SessionWarning
              open={sessionOpen}
              remainingSeconds={45}
              onExtend={() => { sessionOpen = false; status = 'Session extended'; render() }}
              onSignOut={() => { sessionOpen = false; status = 'Signed out'; render() }}
              onExpire={() => { sessionOpen = false; status = 'Session expired'; render() }}
            />
            <output aria-live="polite">{status || 'Idle'}</output>
          </div>,
        )
        break
      case 'cookie-consent':
        root.render(
          <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
            <button type="button" class="showcase__trigger" mix={[on('click', () => { cookieOpen = true; render() })]}>Cookie settings (Remix)</button>
            <CookieConsent
              open={cookieOpen}
              modal
              onOpenChange={open => { cookieOpen = open; render() }}
              onSave={(_prefs, choice) => { cookieOpen = false; status = `Saved choice: ${choice}`; render() }}
            />
            <output aria-live="polite">{status || 'No choice yet'}</output>
          </div>,
        )
        break
      case 'notification-center':
        root.render(
          <div style="display:flex;gap:0.75rem;align-items:center">
            <NotificationCenter
              items={items}
              dismissible
              onMarkRead={(id, read) => { items = items.map(i => i.id === id ? { ...i, read } : i); render() }}
              onMarkAllRead={() => { items = items.map(i => ({ ...i, read: true })); status = 'All read'; render() }}
              onDismiss={id => { items = items.filter(i => i.id !== id); render() }}
            />
            <output aria-live="polite">{status || `${items.filter(i => !i.read).length} unread`}</output>
          </div>,
        )
        break
      case 'swipe-actions':
        root.render(
          <div style="display:grid;gap:0.5rem;max-inline-size:28rem">
            <SwipeActions leadingActions={sampleSwipeLeading} trailingActions={sampleSwipeTrailing} onAction={id => { status = `Action: ${id}`; render() }}>
              <div><strong>Algebra homework #4</strong><div style="font-size:0.875rem;color:var(--um-foreground-600)">Swipe or open menu</div></div>
            </SwipeActions>
            <output aria-live="polite">{status || 'No action yet'}</output>
          </div>,
        )
        break
      case 'pull-to-refresh':
        root.render(
          <div style="display:grid;gap:0.5rem;max-inline-size:28rem">
            <PullToRefresh showRefreshButton onRefresh={() => { refreshes++; status = `Refreshed ${refreshes}×`; render() }}>
              <div style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium)">Course feed items (pull down or click Refresh)</div>
            </PullToRefresh>
            <output aria-live="polite">{status || 'Ready'}</output>
          </div>,
        )
        break
    }
    root.flush()
  }

  render()
  return () => root.dispose()
}
