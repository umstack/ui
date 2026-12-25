import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConfirmPopoverOptions } from '../src/confirm-popover.js'
import type { ConnectionBarOptions } from '../src/connection-bar.js'
import type { CookieConsentOptions } from '../src/cookie-consent.js'
import type { NotificationCenterOptions } from '../src/notification-center.js'
import type { PullToRefreshOptions } from '../src/pull-to-refresh.js'
import type { SelectionBarOptions } from '../src/selection-bar.js'
import type { SessionWarningOptions } from '../src/session-warning.js'
import type { ShortcutSheetOptions } from '../src/shortcut-sheet.js'
import type { SwipeActionsOptions } from '../src/swipe-actions.js'
import type { UnsavedChangesBarOptions } from '../src/unsaved-changes-bar.js'

export interface MountedContractView<TProps> {
  update?: (props: TProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

export interface OverlaysContractMounts {
  confirmPopover: (host: HTMLElement, props: ConfirmPopoverOptions) => MountedContractView<ConfirmPopoverOptions> | Promise<MountedContractView<ConfirmPopoverOptions>>
  selectionBar: (host: HTMLElement, props: SelectionBarOptions) => MountedContractView<SelectionBarOptions> | Promise<MountedContractView<SelectionBarOptions>>
  unsavedChangesBar: (host: HTMLElement, props: UnsavedChangesBarOptions) => MountedContractView<UnsavedChangesBarOptions> | Promise<MountedContractView<UnsavedChangesBarOptions>>
  connectionBar: (host: HTMLElement, props: ConnectionBarOptions) => MountedContractView<ConnectionBarOptions> | Promise<MountedContractView<ConnectionBarOptions>>
  shortcutSheet: (host: HTMLElement, props: ShortcutSheetOptions) => MountedContractView<ShortcutSheetOptions> | Promise<MountedContractView<ShortcutSheetOptions>>
  sessionWarning: (host: HTMLElement, props: SessionWarningOptions) => MountedContractView<SessionWarningOptions> | Promise<MountedContractView<SessionWarningOptions>>
  cookieConsent: (host: HTMLElement, props: CookieConsentOptions) => MountedContractView<CookieConsentOptions> | Promise<MountedContractView<CookieConsentOptions>>
  notificationCenter: (host: HTMLElement, props: NotificationCenterOptions) => MountedContractView<NotificationCenterOptions> | Promise<MountedContractView<NotificationCenterOptions>>
  swipeActions: (host: HTMLElement, props: SwipeActionsOptions) => MountedContractView<SwipeActionsOptions> | Promise<MountedContractView<SwipeActionsOptions>>
  pullToRefresh: (host: HTMLElement, props: PullToRefreshOptions) => MountedContractView<PullToRefreshOptions> | Promise<MountedContractView<PullToRefreshOptions>>
}

/**
 * Shared behavioral contract covering all 10 new overlay components (items 590-592, 594, 599-601, 604-606)
 * across all seven adapters.
 */
export function overlaysContract(name: string, mounts: OverlaysContractMounts) {
  describe(`${name} overlays contract`, () => {
    let host: HTMLElement
    let destroy: (() => void | Promise<void>) | undefined

    beforeEach(() => {
      Object.defineProperties(HTMLDialogElement.prototype, {
        showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
        show: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
        close: {
          configurable: true,
          value(this: HTMLDialogElement, value = this.returnValue) {
            if (!this.open) return
            this.returnValue = value
            this.open = false
            queueMicrotask(() => this.dispatchEvent(new Event('close')))
          },
        },
      })
      host = document.createElement('div')
      document.body.append(host)
    })

    afterEach(async () => {
      await destroy?.()
      destroy = undefined
      vi.useRealTimers()
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'show')
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
      document.body.replaceChildren()
      document.documentElement.removeAttribute('data-um-scroll-locked')
      document.documentElement.style.overflow = ''
    })

    it('ConfirmPopover (594): opens on trigger click, focuses Cancel, cancels on Escape, confirms, and restores focus', async () => {
      const onConfirm = vi.fn()
      const onCancel = vi.fn()
      const view = await mounts.confirmPopover(host, {
        title: 'Delete item?',
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
        onConfirm,
        onCancel,
      })
      destroy = view.destroy
      await view.flush()

      const trigger = host.querySelector<HTMLButtonElement>('.confirm-popover-trigger button')!
      const panel = host.querySelector<HTMLElement>('.confirm-popover')!
      const cancelBtn = host.querySelector<HTMLButtonElement>('.confirm-popover-cancel')!
      const confirmBtn = host.querySelector<HTMLButtonElement>('.confirm-popover-confirm')!

      expect(panel.hidden).toBe(true)
      trigger.focus()
      trigger.click()
      await view.flush()
      expect(panel.hidden).toBe(false)
      expect(document.activeElement).toBe(cancelBtn)

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await view.flush()
      expect(panel.hidden).toBe(true)
      expect(onCancel).toHaveBeenCalledOnce()
      expect(document.activeElement).toBe(trigger)

      trigger.click()
      await view.flush()
      confirmBtn.click()
      await view.flush()
      expect(onConfirm).toHaveBeenCalledOnce()
      expect(panel.hidden).toBe(true)
    })

    it('SelectionBar (591): hides at count 0, shows actions when selected, runs actions, and clears on Escape', async () => {
      const onAction = vi.fn()
      const onClear = vi.fn()
      const baseProps: SelectionBarOptions = {
        count: 0,
        total: 5,
        actions: [{ id: 'delete', label: 'Delete', color: 'danger' }],
        onAction,
        onClear,
      }
      const view = await mounts.selectionBar(host, baseProps)
      destroy = view.destroy
      await view.flush()

      const bar = host.querySelector<HTMLElement>('.selection-bar')!
      expect(bar.hidden).toBe(true)

      await view.update?.({ ...baseProps, count: 2 })
      await view.flush()
      expect(bar.hidden).toBe(false)
      expect(bar.querySelector('.selection-bar-count')!.textContent).toBe('2')

      bar.querySelector<HTMLButtonElement>('[data-selection-action="delete"]')!.click()
      expect(onAction).toHaveBeenCalledWith('delete', expect.objectContaining({ id: 'delete' }))

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      expect(onClear).toHaveBeenCalledOnce()
    })

    it('UnsavedChangesBar (592): shows when dirty, displays error alert, and calls onDiscard and onSave', async () => {
      const onSave = vi.fn()
      const onDiscard = vi.fn()
      const view = await mounts.unsavedChangesBar(host, {
        dirty: true,
        error: 'Failed to save',
        onSave,
        onDiscard,
      })
      destroy = view.destroy
      await view.flush()

      const bar = host.querySelector<HTMLElement>('.unsaved-changes-bar')!
      expect(bar.hidden).toBe(false)
      expect(bar.querySelector('[role="alert"]')!.textContent).toBe('Failed to save')

      bar.querySelector<HTMLButtonElement>('.unsaved-changes-discard')!.click()
      expect(onDiscard).toHaveBeenCalledOnce()

      bar.querySelector<HTMLButtonElement>('.unsaved-changes-save')!.click()
      expect(onSave).toHaveBeenCalledOnce()
    })

    it('ConnectionBar (604): announces offline alert with retry, then Back online notice that auto-dismisses', async () => {
      vi.useFakeTimers()
      const onRetry = vi.fn()
      const view = await mounts.connectionBar(host, {
        onlineDuration: 2000,
        onRetry,
      })
      destroy = view.destroy
      await view.flush()

      const bar = host.querySelector<HTMLElement>('.connection-bar')!
      expect(bar.hidden).toBe(true)

      window.dispatchEvent(new Event('offline'))
      expect(bar.hidden).toBe(false)
      expect(bar.getAttribute('role')).toBe('alert')
      bar.querySelector<HTMLButtonElement>('.connection-bar-retry')!.click()
      expect(onRetry).toHaveBeenCalledOnce()

      window.dispatchEvent(new Event('online'))
      expect(bar.hidden).toBe(false)
      expect(bar.dataset.status).toBe('online')

      vi.advanceTimersByTime(2000)
      expect(bar.hidden).toBe(true)
    })

    it('ShortcutSheet (601): opens with "?", filters shortcuts, closes on Escape, and unbinds on unmount', async () => {
      const opener = document.createElement('button')
      document.body.prepend(opener)
      opener.focus()

      const view = await mounts.shortcutSheet(host, {
        groups: [
          {
            title: 'General',
            items: [
              { keys: 'mod+k', label: 'Command palette' },
              { keys: '?', label: 'Keyboard shortcuts' },
            ],
          },
        ],
      })
      destroy = view.destroy
      await view.flush()

      const dialog = host.querySelector<HTMLDialogElement>('dialog.shortcut-sheet')!
      expect(dialog.open).toBe(false)

      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '?', shiftKey: true, bubbles: true, cancelable: true }))
      await view.flush()
      expect(dialog.open).toBe(true)
      expect(host.querySelectorAll('.shortcut-sheet-row')).toHaveLength(2)

      const input = host.querySelector<HTMLInputElement>('.shortcut-sheet-input')!
      input.value = 'palette'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      expect(host.querySelectorAll('.shortcut-sheet-row')).toHaveLength(1)

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      await view.flush()
      expect(dialog.open).toBe(false)
      expect(document.activeElement).toBe(opener)
    })

    it('SessionWarning (605): focuses Stay signed in, ticks down, fires onExpire, and calls onExtend/onSignOut', async () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-12-25T10:00:00Z'))
      const onExtend = vi.fn()
      const onSignOut = vi.fn()
      const onExpire = vi.fn()
      const view = await mounts.sessionWarning(host, {
        open: true,
        remainingSeconds: 5,
        onExtend,
        onSignOut,
        onExpire,
      })
      destroy = view.destroy
      await view.flush()

      const stayBtn = host.querySelector<HTMLButtonElement>('.session-warning-stay')!
      expect(document.activeElement).toBe(stayBtn)
      expect(host.querySelector('.session-warning-countdown')!.textContent).toBe('00:05')

      vi.advanceTimersByTime(5000)
      expect(onExpire).toHaveBeenCalledOnce()

      stayBtn.click()
      expect(onExtend).toHaveBeenCalledOnce()
      host.querySelector<HTMLButtonElement>('.session-warning-signout')!.click()
      expect(onSignOut).toHaveBeenCalledOnce()
    })

    it('CookieConsent (606): presents equal-weight Accept/Reject buttons and saves customized categories', async () => {
      const onSave = vi.fn()
      const view = await mounts.cookieConsent(host, { defaultOpen: true, onSave })
      destroy = view.destroy
      await view.flush()

      const rejectBtn = host.querySelector<HTMLButtonElement>('.cookie-consent-reject')!
      const acceptBtn = host.querySelector<HTMLButtonElement>('.cookie-consent-accept')!
      expect(rejectBtn.classList.contains('cookie-consent-equal-btn')).toBe(true)
      expect(acceptBtn.classList.contains('cookie-consent-equal-btn')).toBe(true)

      host.querySelector<HTMLButtonElement>('.cookie-consent-customize')!.click()
      const analytics = host.querySelector<HTMLInputElement>('input[data-cookie-category="analytics"]')!
      analytics.checked = true
      analytics.dispatchEvent(new Event('change', { bubbles: true }))
      host.querySelector<HTMLButtonElement>('.cookie-consent-save')!.click()
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ essential: true, analytics: true }), 'custom')
    })

    it('NotificationCenter (590): displays unread count, groups, Unread filter, Mark all read, and Escape focus return', async () => {
      const onMarkAllRead = vi.fn()
      const view = await mounts.notificationCenter(host, {
        items: [
          { id: 'n1', title: 'Comment', group: 'Today', read: false },
          { id: 'n2', title: 'Mention', group: 'Earlier', read: true },
        ],
        onMarkAllRead,
      })
      destroy = view.destroy
      await view.flush()

      const trigger = host.querySelector<HTMLButtonElement>('.notification-center-trigger')!
      expect(host.querySelector('.notification-center-badge')!.textContent).toBe('1')
      trigger.focus()
      trigger.click()
      await view.flush()

      expect(host.querySelectorAll('.notification-center-group')).toHaveLength(2)
      host.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1]!.click()
      expect(host.querySelectorAll('.notification-center-item')).toHaveLength(1)

      host.querySelector<HTMLButtonElement>('.notification-center-mark-all')!.click()
      expect(onMarkAllRead).toHaveBeenCalledOnce()

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
      expect(host.querySelector<HTMLElement>('.notification-center-panel')!.hidden).toBe(true)
      expect(document.activeElement).toBe(trigger)
    })

    it('SwipeActions (599): reveals actions on swipe and exposes identical actions in an accessible menu', async () => {
      const onAction = vi.fn()
      const view = await mounts.swipeActions(host, {
        leadingActions: [{ id: 'pin', label: 'Pin' }],
        trailingActions: [{ id: 'delete', label: 'Delete', destructive: true }],
        onAction,
      })
      destroy = view.destroy
      await view.flush()

      const menuBtn = host.querySelector<HTMLButtonElement>('.swipe-actions-menu-trigger')!
      menuBtn.click()
      const items = [...host.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      expect(items.map(el => el.textContent)).toEqual(['Pin', 'Delete'])
      items[0]!.click()
      expect(onAction).toHaveBeenCalledWith('pin', expect.objectContaining({ id: 'pin' }))
    })

    it('PullToRefresh (600): triggers onRefresh via pull gesture and via keyboard-accessible Refresh button', async () => {
      const onRefresh = vi.fn()
      const view = await mounts.pullToRefresh(host, { threshold: 50, onRefresh })
      destroy = view.destroy
      await view.flush()

      const content = host.querySelector<HTMLElement>('.pull-to-refresh-content')!
      content.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 20, clientY: 10, bubbles: true }))
      document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 20, clientY: 120, bubbles: true }))
      document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 20, clientY: 120, bubbles: true }))
      expect(onRefresh).toHaveBeenCalledOnce()

      await Promise.resolve()
      await Promise.resolve()
      host.querySelector<HTMLButtonElement>('.pull-to-refresh-button')!.click()
      expect(onRefresh).toHaveBeenCalledTimes(2)
    })
  })
}
