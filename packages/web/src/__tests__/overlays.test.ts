import '../register.js'
import type {
  UmConfirmPopover,
  UmConnectionBar,
  UmCookieConsent,
  UmNotificationCenter,
  UmPullToRefresh,
  UmSelectionBar,
  UmSessionWarning,
  UmShortcutSheet,
  UmSwipeActions,
  UmUnsavedChangesBar,
} from '../index.js'
import { overlaysContract } from '../../../core/test-support/overlays-contract.js'

overlaysContract('Web', {
  confirmPopover(host, props) {
    const el = document.createElement('um-confirm-popover') as UmConfirmPopover
    if (props.title) el.setAttribute('title', props.title)
    if (props.confirmLabel) el.setAttribute('confirm-label', props.confirmLabel)
    if (props.cancelLabel) el.setAttribute('cancel-label', props.cancelLabel)
    el.onConfirm = props.onConfirm
    el.onCancel = props.onCancel
    el.innerHTML = '<button type="button">Delete</button>'
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  selectionBar(host, props) {
    const el = document.createElement('um-selection-bar') as UmSelectionBar
    const apply = (next: typeof props) => {
      el.count = next.count
      if (next.total !== undefined) el.setAttribute('total', String(next.total))
      el.actions = next.actions ?? []
      el.onAction = next.onAction
      el.onClear = next.onClear
      el.onSelectAll = next.onSelectAll
    }
    apply(props)
    host.append(el)
    return { update: apply, flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  unsavedChangesBar(host, props) {
    const el = document.createElement('um-unsaved-changes-bar') as UmUnsavedChangesBar
    el.dirty = props.dirty
    if (props.error) el.setAttribute('error', props.error)
    el.onSave = props.onSave
    el.onDiscard = props.onDiscard
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  connectionBar(host, props) {
    const el = document.createElement('um-connection-bar') as UmConnectionBar
    if (props.onlineDuration !== undefined) el.setAttribute('online-duration', String(props.onlineDuration))
    el.onRetry = props.onRetry
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  shortcutSheet(host, props) {
    const el = document.createElement('um-shortcut-sheet') as UmShortcutSheet
    el.groups = props.groups
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  sessionWarning(host, props) {
    const el = document.createElement('um-session-warning') as UmSessionWarning
    el.open = props.open
    el.setAttribute('remaining-seconds', String(props.remainingSeconds))
    el.onExtend = props.onExtend
    el.onSignOut = props.onSignOut
    el.onExpire = props.onExpire
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  cookieConsent(host, props) {
    const el = document.createElement('um-cookie-consent') as UmCookieConsent
    if (props.defaultOpen) el.setAttribute('default-open', '')
    el.onSave = props.onSave
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  notificationCenter(host, props) {
    const el = document.createElement('um-notification-center') as UmNotificationCenter
    el.items = props.items
    el.onMarkAllRead = props.onMarkAllRead
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  swipeActions(host, props) {
    const el = document.createElement('um-swipe-actions') as UmSwipeActions
    el.leadingActions = props.leadingActions ?? []
    el.trailingActions = props.trailingActions ?? []
    el.onAction = props.onAction
    el.innerHTML = '<span>Row</span>'
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
  pullToRefresh(host, props) {
    const el = document.createElement('um-pull-to-refresh') as UmPullToRefresh
    if (props.threshold !== undefined) el.setAttribute('threshold', String(props.threshold))
    el.onRefresh = props.onRefresh
    el.innerHTML = '<p>Items</p>'
    host.append(el)
    return { flush: () => Promise.resolve(), destroy: () => el.remove() }
  },
})
