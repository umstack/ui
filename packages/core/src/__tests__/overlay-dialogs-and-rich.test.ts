import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CookieConsentController, type CookieConsentOptions } from '../cookie-consent.js'
import { NotificationCenterController, type NotificationCenterOptions } from '../notification-center.js'
import { PullToRefreshController, type PullToRefreshOptions } from '../pull-to-refresh.js'
import { SessionWarningController, formatSessionCountdown, type SessionWarningOptions } from '../session-warning.js'
import { ShortcutSheetController, type ShortcutSheetOptions } from '../shortcut-sheet.js'
import { SwipeActionsController, type SwipeActionsOptions } from '../swipe-actions.js'

const cleanups: (() => void)[] = []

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
})

afterEach(() => {
  for (const fn of cleanups.splice(0)) fn()
  vi.useRealTimers()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'show')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-um-scroll-locked')
  document.documentElement.style.overflow = ''
})

describe('ShortcutSheetController (601)', () => {
  it('opens on "?" outside inputs, filters Ukrainian & English shortcuts, and closes on Escape', () => {
    const root = document.createElement('div')
    const outsideInput = document.createElement('input')
    document.body.append(outsideInput, root)

    const opts: ShortcutSheetOptions = {
      groups: [
        {
          title: 'Навігація',
          items: [
            { keys: 'mod+k', label: 'Палітра команд', description: 'Пошук дій' },
            { keys: '?', label: 'Гарячі клавіші' },
          ],
        },
        {
          title: 'Editing',
          items: [{ keys: 'mod+s', label: 'Save document' }],
        },
      ],
    }
    const controller = new ShortcutSheetController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const dialog = root.querySelector<HTMLDialogElement>('dialog.shortcut-sheet')!
    expect(dialog.open).toBe(false)

    // "?" inside an input must NOT open the sheet.
    outsideInput.focus()
    outsideInput.dispatchEvent(new KeyboardEvent('keydown', { key: '?', shiftKey: true, bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(false)

    // "?" outside inputs opens the sheet.
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '?', shiftKey: true, bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(true)
    expect(root.querySelectorAll('.shortcut-sheet-row')).toHaveLength(3)

    // Filter with Ukrainian query
    const input = root.querySelector<HTMLInputElement>('.shortcut-sheet-input')!
    input.value = 'палітра'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(root.querySelectorAll('.shortcut-sheet-row')).toHaveLength(1)

    // Escape closes
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(false)
  })
})

describe('SessionWarningController (605)', () => {
  it('counts down using wall clock, announces at milestones, focuses Stay signed in, and fires onExpire at 0', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-25T10:00:00Z'))

    const root = document.createElement('div')
    document.body.append(root)

    const onExtend = vi.fn()
    const onSignOut = vi.fn()
    const onExpire = vi.fn()
    const opts: SessionWarningOptions = {
      open: true,
      remainingSeconds: 15,
      onExtend,
      onSignOut,
      onExpire,
    }
    const controller = new SessionWarningController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const stayBtn = root.querySelector<HTMLButtonElement>('.session-warning-stay')!
    const output = root.querySelector<HTMLOutputElement>('.session-warning-countdown')!
    const status = root.querySelector<HTMLElement>('.session-warning-status')!

    expect(formatSessionCountdown(65)).toBe('01:05')
    expect(document.activeElement).toBe(stayBtn)
    expect(output.textContent).toBe('00:15')
    expect(status.textContent).toContain('00:15')

    vi.advanceTimersByTime(5000)
    expect(output.textContent).toBe('00:10')
    expect(status.textContent).toContain('00:10')

    vi.advanceTimersByTime(10000)
    expect(output.textContent).toBe('00:00')
    expect(onExpire).toHaveBeenCalledOnce()

    stayBtn.click()
    expect(onExtend).toHaveBeenCalledOnce()
    root.querySelector<HTMLButtonElement>('.session-warning-signout')!.click()
    expect(onSignOut).toHaveBeenCalledOnce()
  })
})

describe('CookieConsentController (606)', () => {
  it('renders equal-class Accept all and Reject all buttons and saves custom category choices', () => {
    const root = document.createElement('div')
    document.body.append(root)

    const onSave = vi.fn()
    const opts: CookieConsentOptions = { defaultOpen: true, onSave }
    const controller = new CookieConsentController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const rejectBtn = root.querySelector<HTMLButtonElement>('.cookie-consent-reject')!
    const acceptBtn = root.querySelector<HTMLButtonElement>('.cookie-consent-accept')!
    expect(rejectBtn.classList.contains('cookie-consent-equal-btn')).toBe(true)
    expect(acceptBtn.classList.contains('cookie-consent-equal-btn')).toBe(true)

    // Customize categories
    root.querySelector<HTMLButtonElement>('.cookie-consent-customize')!.click()
    const analytics = root.querySelector<HTMLInputElement>('input[data-cookie-category="analytics"]')!
    const essential = root.querySelector<HTMLInputElement>('input[data-cookie-category="essential"]')!
    expect(essential.disabled).toBe(true)
    expect(essential.checked).toBe(true)

    analytics.checked = true
    analytics.dispatchEvent(new Event('change', { bubbles: true }))
    root.querySelector<HTMLButtonElement>('.cookie-consent-save')!.click()

    expect(onSave).toHaveBeenCalledWith(
      { essential: true, preferences: false, analytics: true, marketing: false },
      'custom',
    )
    expect(root.querySelector<HTMLDialogElement>('dialog')!.open).toBe(false)
  })
})

describe('NotificationCenterController (590)', () => {
  it('groups items, filters unread, marks all as read, and restores focus on Escape', () => {
    const root = document.createElement('div')
    root.className = 'notification-center'
    document.body.append(root)

    const onMarkAllRead = vi.fn()
    const opts: NotificationCenterOptions = {
      items: [
        { id: '1', title: 'Новий коментар', group: 'Сьогодні', read: false },
        { id: '2', title: 'Оцінку виставлено', group: 'Сьогодні', read: true },
        { id: '3', title: 'Запрошення в курс', group: 'Раніше', read: false },
      ],
      dismissible: true,
      onMarkAllRead,
    }
    const controller = new NotificationCenterController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const trigger = root.querySelector<HTMLButtonElement>('.notification-center-trigger')!
    expect(root.querySelector('.notification-center-badge')!.textContent).toBe('2')

    trigger.focus()
    trigger.click()
    expect(root.querySelectorAll('.notification-center-group')).toHaveLength(2)
    expect(root.querySelectorAll('.notification-center-item')).toHaveLength(3)

    // Switch to Unread tab
    root.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1]!.click()
    expect(root.querySelectorAll('.notification-center-item')).toHaveLength(2)

    // Mark all as read
    root.querySelector<HTMLButtonElement>('.notification-center-mark-all')!.click()
    expect(onMarkAllRead).toHaveBeenCalledOnce()

    // Escape closes and restores focus
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(root.querySelector<HTMLElement>('.notification-center-panel')!.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })
})

describe('SwipeActionsController (599)', () => {
  it('reveals actions on pointer swipe and exposes the exact same actions in an accessible menu', () => {
    const root = document.createElement('div')
    root.className = 'swipe-actions'
    root.innerHTML = '<div class="swipe-actions-content">Row item</div>'
    document.body.append(root)

    const onAction = vi.fn()
    const opts: SwipeActionsOptions = {
      leadingActions: [{ id: 'pin', label: 'Закріпити', color: 'primary' }],
      trailingActions: [{ id: 'delete', label: 'Видалити', destructive: true }],
      onAction,
    }
    const controller = new SwipeActionsController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    // Swipe left to reveal trailing action
    const surface = root.querySelector<HTMLElement>('.swipe-actions-surface')!
    surface.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 200, clientY: 20, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 100, clientY: 20, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 100, clientY: 20, bubbles: true }))
    expect(controller.state.side).toBe('trailing')

    // Menu exposes exact same actions
    const menuTrigger = root.querySelector<HTMLButtonElement>('.swipe-actions-menu-trigger')!
    menuTrigger.click()
    const menuItems = [...root.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    expect(menuItems.map(el => el.textContent)).toEqual(['Закріпити', 'Видалити'])

    menuItems[1]!.click()
    expect(onAction).toHaveBeenCalledWith('delete', expect.objectContaining({ id: 'delete', destructive: true }))
    expect(controller.state.side).toBe('none')
  })
})

describe('PullToRefreshController (600)', () => {
  it('triggers refresh on pull past threshold and via the keyboard-accessible refresh button', async () => {
    vi.useFakeTimers()
    const root = document.createElement('div')
    root.className = 'pull-to-refresh'
    root.innerHTML = '<div class="pull-to-refresh-content"><p>List</p></div>'
    document.body.append(root)

    let finishRefresh!: () => void
    const onRefresh = vi.fn(() => new Promise<void>(r => { finishRefresh = r }))
    const opts: PullToRefreshOptions = { threshold: 60, onRefresh }
    const controller = new PullToRefreshController(root, () => opts)
    controller.connect()
    cleanups.push(() => controller.disconnect())

    const content = root.querySelector<HTMLElement>('.pull-to-refresh-content')!
    content.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 50, clientY: 10, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 50, clientY: 130, bubbles: true }))
    expect(controller.currentState).toBe('ready')

    document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 50, clientY: 130, bubbles: true }))
    expect(controller.currentState).toBe('refreshing')
    expect(onRefresh).toHaveBeenCalledOnce()

    finishRefresh()
    await Promise.resolve()
    await Promise.resolve()
    expect(controller.currentState).toBe('complete')

    vi.advanceTimersByTime(600)
    expect(controller.currentState).toBe('idle')

    // Keyboard button alternative
    root.querySelector<HTMLButtonElement>('.pull-to-refresh-button')!.click()
    expect(onRefresh).toHaveBeenCalledTimes(2)
  })
})
