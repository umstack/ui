import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deferred } from '../src/__tests__/support/deferred.js'
import { pressEscape, stubNativeDialog, type NativeDialogStub } from '../src/__tests__/support/native-dialog.js'
import { pointerDrag, touchDrag } from '../src/__tests__/support/pointer.js'
import { createOverlayQueue } from '../src/overlay-queue.js'
import type { ConfirmPopoverOptions } from '../src/confirm-popover.js'
import type { ConnectionBarOptions } from '../src/connection-bar.js'
import { readCookieConsent, type CookieConsentOptions } from '../src/cookie-consent.js'
import type { NotificationCenterOptions } from '../src/notification-center.js'
import type { PullToRefreshOptions } from '../src/pull-to-refresh.js'
import type { SelectionBarOptions } from '../src/selection-bar.js'
import type { SessionWarningOptions } from '../src/session-warning.js'
import type { ShortcutSheetOptions } from '../src/shortcut-sheet.js'
import type { SwipeActionsOptions } from '../src/swipe-actions.js'
import type { UnsavedChangesBarOptions } from '../src/unsaved-changes-bar.js'

export interface MountedOverlay<TProps> {
  /** Render again with all the options the owner has now. */
  update: (props: TProps) => void | Promise<void>
  flush: () => void | Promise<void>
  destroy: () => void | Promise<void>
}

type Mount<TProps> = (host: HTMLElement, props: TProps) => MountedOverlay<TProps> | Promise<MountedOverlay<TProps>>

export interface OverlaysContractMounts {
  /** Its own content is `<button type="button">Видалити</button>`. */
  confirmPopover: Mount<ConfirmPopoverOptions>
  selectionBar: Mount<SelectionBarOptions>
  unsavedChangesBar: Mount<UnsavedChangesBarOptions>
  connectionBar: Mount<ConnectionBarOptions>
  shortcutSheet: Mount<ShortcutSheetOptions>
  sessionWarning: Mount<SessionWarningOptions>
  cookieConsent: Mount<CookieConsentOptions>
  notificationCenter: Mount<NotificationCenterOptions>
  /** Its own content is `<span>Лист</span>`. */
  swipeActions: Mount<SwipeActionsOptions>
  /** Its own content is `<p>Записи</p>`. */
  pullToRefresh: Mount<PullToRefreshOptions>
}

type Texts<T> = Required<{ [K in keyof T as NonNullable<T[K]> extends string ? string extends NonNullable<T[K]> ? K : never : never]: string }>

/** Every text of every component. A new text option fails the type check here until an adapter test covers it. */
const texts = {
  confirmPopover: {
    title: 'Видалити групу?', description: 'Це назавжди', confirmLabel: 'Так', cancelLabel: 'Ні', failedLabel: 'Не вдалося видалити',
  } satisfies Texts<ConfirmPopoverOptions>,
  selectionBar: { label: 'Вибрані рядки', clearLabel: 'Скасувати вибір', selectAllLabel: 'Вибрати всі' } satisfies Texts<SelectionBarOptions>,
  unsavedChangesBar: {
    error: '', label: 'Зміни', message: 'Є незбережені зміни', saveLabel: 'Зберегти', savingLabel: 'Зберігаємо', savedLabel: 'Збережено',
    failedLabel: 'Не вдалося зберегти', discardLabel: 'Відкинути',
  } satisfies Texts<UnsavedChangesBarOptions>,
  connectionBar: {
    offlineMessage: 'Немає звʼязку', reconnectingMessage: 'Зʼєднуємо', onlineMessage: 'Звʼязок є', retryLabel: 'Ще раз', dismissLabel: 'Закрити',
  } satisfies Texts<ConnectionBarOptions>,
  shortcutSheet: {
    label: 'Гарячі клавіші', searchPlaceholder: 'Пошук', emptyContent: 'Нічого немає', closeLabel: 'Закрити', locale: 'uk', hotkey: '?',
  } satisfies Texts<ShortcutSheetOptions> & { hotkey: string },
  sessionWarning: {
    title: 'Ще тут?', description: 'Сеанс закінчується', staySignedInLabel: 'Залишитися', signOutLabel: 'Вийти', error: '',
    failedLabel: 'Не вдалося продовжити',
  } satisfies Texts<SessionWarningOptions>,
  cookieConsent: {
    title: 'Файли кукі', description: 'Вибір за вами', policyHref: '/privacy', policyLabel: 'Політика', acceptAllLabel: 'Прийняти',
    rejectAllLabel: 'Відхилити', customizeLabel: 'Налаштувати', saveLabel: 'Зберегти', storageKey: '',
  } satisfies Texts<CookieConsentOptions>,
  notificationCenter: {
    triggerLabel: 'Сповіщення', title: 'Повідомлення', allLabel: 'Усі', unreadLabel: 'Нові', markAllReadLabel: 'Прочитати все',
    markReadLabel: 'Прочитано', markUnreadLabel: 'Не прочитано', dismissLabel: 'Прибрати', emptyLabel: 'Порожньо',
    emptyUnreadLabel: 'Нових немає', markedAllAnnouncement: 'Усе прочитано',
  } satisfies Texts<NotificationCenterOptions>,
  swipeActions: { menuLabel: 'Дії з листом' } satisfies Texts<SwipeActionsOptions>,
  pullToRefresh: {
    pullLabel: 'Потягніть', releaseLabel: 'Відпустіть', refreshingLabel: 'Оновлюємо', completeLabel: 'Оновлено',
    failedLabel: 'Не вдалося оновити', refreshButtonLabel: 'Оновити',
  } satisfies Texts<PullToRefreshOptions>,
}

/** Texts a person can see or hear. */
function wording(root: Element): string {
  const attributes = ['aria-label', 'placeholder', 'title', 'alt', 'aria-valuetext', 'aria-roledescription']
  const named = [root, ...root.querySelectorAll('*')].flatMap(node => attributes.map(name => node.getAttribute(name) ?? ''))
  return [root.textContent, ...named].join(' ')
}

/**
 * The ten overlay parts that core draws: every adapter must pass each option and callback on, keep the state of the part
 * when its owner renders again, keep the content of the application, and clean up. Core tests cover the finer behaviour.
 */
export function overlaysContract(name: string, mounts: OverlaysContractMounts) {
  describe(`${name} overlays`, () => {
    let host: HTMLElement
    let page: HTMLButtonElement
    let native: NativeDialogStub
    let mounted: MountedOverlay<never>[]

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
      native = stubNativeDialog()
      mounted = []
      page = document.createElement('button')
      host = document.createElement('div')
      document.body.append(page, host)
    })

    afterEach(async () => {
      for (const view of mounted) await view.destroy()
      document.body.replaceChildren()
      localStorage.clear()
      native.restore()
      vi.restoreAllMocks()
      vi.useRealTimers()
    })

    async function show<T>(mount: Mount<T>, initial: NoInfer<T>) {
      let options: T = initial
      const view = await mount(host, options)
      mounted.push(view as MountedOverlay<never>)
      await view.flush()
      const find = <E extends HTMLElement = HTMLButtonElement>(selector: string) => {
        const node = host.querySelector<E>(selector)
        if (!node) throw new Error(`${name} did not render ${selector}`)
        return node
      }
      return {
        find,
        all: (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)],
        text: (selector: string) => find(selector).textContent!.trim(),
        flush: () => view.flush(),
        press: async (selector: string) => { find(selector).click(); await view.flush() },
        escape: async () => { pressEscape(); await view.flush() },
        update: async (next: Partial<T> = {}) => { options = { ...options, ...next }; await view.update(options); await view.flush() },
        destroy: async () => { mounted.splice(mounted.indexOf(view as MountedOverlay<never>), 1); await view.destroy() },
      }
    }

    function spoken(politeness: 'polite' | 'assertive' = 'polite') {
      vi.advanceTimersByTime(100)
      return document.querySelector(`[data-um-announcer="${politeness}"]`)?.textContent ?? ''
    }

    const latin = /[a-z]{3,}/i

    describe('ConfirmPopover', () => {
      it('asks first, focuses the safe answer, and gives focus back', async () => {
        const onConfirm = vi.fn()
        const onCancel = vi.fn()
        const { find, press, escape } = await show(mounts.confirmPopover, { ...texts.confirmPopover, onConfirm, onCancel })
        const trigger = find('.confirm-popover-trigger button')
        const panel = find('.confirm-popover')
        expect(panel.hidden).toBe(true)
        expect(wording(host)).not.toMatch(latin)

        await press('.confirm-popover-trigger button')
        expect(panel.hidden).toBe(false)
        expect(document.activeElement).toBe(find('.confirm-popover-cancel'))
        await escape()
        expect(panel.hidden).toBe(true)
        expect(document.activeElement).toBe(trigger)
        expect(onCancel).toHaveBeenCalledOnce()

        await press('.confirm-popover-trigger button')
        await press('.confirm-popover-confirm')
        expect(onConfirm).toHaveBeenCalledOnce()
        expect(panel.hidden).toBe(true)
      })

      it('stays open and busy until a slow action is done, and says when it failed', async () => {
        const attempts = [deferred(), deferred()]
        const onConfirm = vi.fn(() => attempts[onConfirm.mock.calls.length - 1]!.promise)
        const { find, press, text, flush, update } = await show(mounts.confirmPopover, { ...texts.confirmPopover, onConfirm })
        await press('.confirm-popover-trigger button')
        await press('.confirm-popover-confirm')
        await press('.confirm-popover-confirm')
        expect(onConfirm).toHaveBeenCalledOnce()
        await update({ title: 'Точно?' })
        expect(find('.confirm-popover-confirm').getAttribute('aria-disabled')).toBe('true')

        await attempts[0]!.reject()
        await flush()
        expect(text('.confirm-popover-error')).toBe('Не вдалося видалити')
        await press('.confirm-popover-confirm')
        await attempts[1]!.resolve()
        await flush()
        expect(find('.confirm-popover').hidden).toBe(true)
      })

      it('stays open with its focus when the owner renders again', async () => {
        const { find, press, text, update } = await show(mounts.confirmPopover, { title: 'Видалити?' })
        const trigger = find('.confirm-popover-trigger button')
        await press('.confirm-popover-trigger button')
        const focused = document.activeElement
        await update({ title: 'Видалити 3 групи?', color: 'danger' })
        expect(text('.confirm-popover-title')).toBe('Видалити 3 групи?')
        expect(find('.confirm-popover').hidden).toBe(false)
        expect(document.activeElement).toBe(focused)
        expect(find('.confirm-popover-trigger button')).toBe(trigger)
      })
    })

    describe('SelectionBar', () => {
      const actions = [{ id: 'move', label: 'Перенести' }, { id: 'delete', label: 'Видалити', color: 'danger' as const }]

      it('appears with the selection, runs actions, and clears on Escape', async () => {
        const onAction = vi.fn()
        const onClear = vi.fn()
        const onSelectAll = vi.fn()
        const formatCount = (count: number, total?: number) => `${count} із ${total}`
        const { find, text, press, update, escape } = await show(mounts.selectionBar, {
          ...texts.selectionBar, count: 0, total: 5, actions, formatCount, onAction, onClear, onSelectAll,
        })
        const bar = find('.selection-bar')
        expect(bar.hidden).toBe(true)
        await update({ count: 2 })
        expect(bar.hidden).toBe(false)
        expect(text('.selection-bar-label')).toBe('2 із 5')
        expect(wording(host)).not.toMatch(latin)

        await press('[data-selection-action="delete"]')
        expect(onAction.mock.calls).toEqual([['delete', actions[1]]])
        await press('.selection-bar-select-all')
        expect(onSelectAll).toHaveBeenCalledOnce()
        await escape()
        await press('.selection-bar-clear')
        expect(onClear).toHaveBeenCalledTimes(2)
        await update({ dismissOnEscape: false })
        await escape()
        expect(onClear).toHaveBeenCalledTimes(2)
      })

      it('offers "Select all" only to an owner that handles it, and keeps the focused action', async () => {
        const { find, update } = await show(mounts.selectionBar, { count: 1, total: 5, actions })
        expect(find('.selection-bar-select-all').hidden).toBe(true)
        const action = find('[data-selection-action="delete"]')
        action.focus()
        await update({ count: 2, actions: structuredClone(actions) })
        expect(document.activeElement).toBe(action)
      })
    })

    describe('UnsavedChangesBar', () => {
      it('saves once, keeps focus, reports a failure, and says when it is saved', async () => {
        const attempts = [deferred(), deferred()]
        const onSave = vi.fn(() => attempts[onSave.mock.calls.length - 1]!.promise)
        const onDiscard = vi.fn()
        const { find, press, text, update, flush } = await show(mounts.unsavedChangesBar, { ...texts.unsavedChangesBar, dirty: true, onSave, onDiscard })
        expect(wording(host)).not.toMatch(latin)
        await press('.unsaved-changes-discard')
        expect(onDiscard).toHaveBeenCalledOnce()

        find('.unsaved-changes-save').focus()
        await press('.unsaved-changes-save')
        await press('.unsaved-changes-save')
        await update()
        expect(onSave).toHaveBeenCalledOnce()
        expect(text('.unsaved-changes-save')).toBe('Зберігаємо')
        expect(document.activeElement).toBe(find('.unsaved-changes-save'))
        await attempts[0]!.reject()
        await flush()
        expect(text('.unsaved-changes-error')).toBe('Не вдалося зберегти')
        await update({ error: 'Назва зайнята' })
        expect(text('.unsaved-changes-error')).toBe('Назва зайнята')

        await update({ error: undefined })
        await press('.unsaved-changes-save')
        await attempts[1]!.resolve()
        await update({ dirty: false })
        expect(find('.unsaved-changes-bar').hidden).toBe(true)
        expect(spoken()).toBe('Збережено')
      })
    })

    describe('ConnectionBar', () => {
      it('waits a moment, offers a retry, and says that the connection is back', async () => {
        const onStatusChange = vi.fn()
        const onRetry = vi.fn()
        const { find, press, text, flush } = await show(mounts.connectionBar, {
          ...texts.connectionBar, offlineDelay: 400, onlineDuration: 2000, onRetry, onStatusChange,
        })
        const bar = find('.connection-bar')
        window.dispatchEvent(new Event('offline'))
        vi.advanceTimersByTime(300)
        expect(bar.hidden).toBe(true)
        vi.advanceTimersByTime(100)
        await flush()
        expect(bar.hidden).toBe(false)
        expect(text('.connection-bar-message')).toBe('Немає звʼязку')
        expect(wording(host)).not.toMatch(latin)
        expect(spoken('assertive')).toBe('Немає звʼязку')
        await press('.connection-bar-retry')
        expect(onRetry).toHaveBeenCalledOnce()

        window.dispatchEvent(new Event('online'))
        await flush()
        expect(text('.connection-bar-message')).toBe('Звʼязок є')
        vi.advanceTimersByTime(2000)
        expect(bar.hidden).toBe(true)
        expect(onStatusChange.mock.calls.at(0)).toEqual(['offline'])
        expect(onStatusChange.mock.calls.at(-1)).toEqual(['online'])
      })

      it('asks the application before it says that the connection is lost', async () => {
        const checkConnection = vi.fn(() => Promise.resolve(true))
        const { find, flush } = await show(mounts.connectionBar, { offlineDelay: 0, checkConnection })
        window.dispatchEvent(new Event('offline'))
        vi.advanceTimersByTime(0)
        await flush()
        await flush()
        expect(checkConnection).toHaveBeenCalledOnce()
        expect(find('.connection-bar').hidden).toBe(true)
      })

      it('follows the status of its owner, without a retry that nobody handles', async () => {
        const { find, update } = await show(mounts.connectionBar, { status: 'offline' })
        expect(find('.connection-bar').hidden).toBe(false)
        expect(find('.connection-bar-retry').hidden).toBe(true)
        await update({ status: 'online' })
        expect(find('.connection-bar').dataset.status).toBe('online')
      })
    })

    describe('ShortcutSheet', () => {
      const groups = [{ title: 'Загальні', items: [{ keys: 'mod+k', label: 'Палітра' }, { keys: '?', label: 'Довідка' }] }]
      const question = (target: Element) =>
        target.dispatchEvent(new KeyboardEvent('keydown', { key: '?', code: 'Digit7', shiftKey: true, bubbles: true, cancelable: true }))

      it('opens with "?", keeps the search when the owner renders again, and closes on Escape', async () => {
        const onOpenChange = vi.fn()
        const formatResults = (count: number) => `Знайдено: ${count}`
        const { find, all, text, flush, update, escape } = await show(mounts.shortcutSheet, { ...texts.shortcutSheet, groups, formatResults, onOpenChange })
        page.focus()
        question(page)
        await flush()
        const dialog = find<HTMLDialogElement>('dialog.shortcut-sheet')
        expect(dialog.open).toBe(true)
        expect(wording(host).replaceAll(/Ctrl|Shift/g, '')).not.toMatch(latin)

        const input = find<HTMLInputElement>('.shortcut-sheet-input')
        expect(document.activeElement).toBe(input)
        input.value = 'палітра'
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await update({ groups: structuredClone(groups) })
        expect(input.value).toBe('палітра')
        expect(document.activeElement).toBe(input)
        expect(all('.shortcut-sheet-row')).toHaveLength(1)
        expect(text('.shortcut-sheet-status')).toBe('Знайдено: 1')

        await escape()
        expect(dialog.open).toBe(false)
        expect(document.activeElement).toBe(page)
        expect(onOpenChange.mock.calls.map(call => call[0])).toEqual([true, false])
      })

      it('stops listening for "?" when it is turned off or gone', async () => {
        const onOpenChange = vi.fn()
        const { find, flush, update, destroy } = await show(mounts.shortcutSheet, { groups, hotkey: false, onOpenChange })
        question(page)
        await flush()
        expect(find<HTMLDialogElement>('dialog').open).toBe(false)
        await update({ hotkey: '?' })
        await destroy()
        question(page)
        expect(onOpenChange).not.toHaveBeenCalled()
      })

      it('waits in the queue of its owner', async () => {
        const queue = createOverlayQueue()
        queue.enqueue({ id: 'other' })
        const { find, flush } = await show(mounts.shortcutSheet, { groups, defaultOpen: true, queue })
        const dialog = find<HTMLDialogElement>('dialog')
        expect(dialog.open).toBe(false)
        queue.release('other')
        await flush()
        expect(dialog.open).toBe(true)
      })
    })

    describe('SessionWarning', () => {
      const formats = { formatRemaining: (seconds: number) => `${seconds} с`, formatAnnouncement: (seconds: number) => `Залишилося ${seconds}` }

      it('counts down, tries again after a failure, and takes a new time', async () => {
        const attempts = [deferred(), deferred()]
        const onExtend = vi.fn(() => attempts[onExtend.mock.calls.length - 1]!.promise)
        const onExpire = vi.fn()
        const { find, text, press, flush, update } = await show(mounts.sessionWarning, {
          ...texts.sessionWarning, ...formats, open: true, remainingSeconds: 20, onExtend, onExpire,
        })
        expect(document.activeElement).toBe(find('.session-warning-stay'))
        expect(text('.session-warning-status')).toBe('Залишилося 20')
        expect(wording(host)).not.toMatch(latin)
        vi.advanceTimersByTime(5000)
        // Another render with the same options must not start the countdown again.
        await update()
        expect(text('.session-warning-countdown')).toBe('15 с')

        await press('.session-warning-stay')
        await press('.session-warning-stay')
        expect(onExtend).toHaveBeenCalledOnce()
        await attempts[0]!.reject()
        await flush()
        expect(text('.session-warning-error')).toBe('Не вдалося продовжити')
        await press('.session-warning-stay')
        await attempts[1]!.resolve()
        await update({ remainingSeconds: 30 })
        expect(text('.session-warning-countdown')).toBe('30 с')
        vi.advanceTimersByTime(29_000)
        expect(onExpire).not.toHaveBeenCalled()
        vi.advanceTimersByTime(1000)
        expect(onExpire).toHaveBeenCalledOnce()
      })

      it('signs out once, and stays open on Escape until its owner closes it', async () => {
        const signOut = deferred()
        const onSignOut = vi.fn(() => signOut.promise)
        const { find, press, escape, update } = await show(mounts.sessionWarning, { open: true, remainingSeconds: 20, onSignOut })
        const dialog = find<HTMLDialogElement>('dialog')
        await escape()
        expect(dialog.open).toBe(true)
        await press('.session-warning-signout')
        await press('.session-warning-signout')
        expect(onSignOut).toHaveBeenCalledOnce()
        await update({ open: false })
        expect(dialog.open).toBe(false)
      })
    })

    describe('CookieConsent', () => {
      const categories = [{ id: 'essential', label: 'Потрібні', required: true }, { id: 'video', label: 'Відео', description: 'Ролики' }]

      it('has one-press answers, saves a choice of its own, and remembers it', async () => {
        const storageKey = `${name}-cookies`
        const onSave = vi.fn()
        const onOpenChange = vi.fn()
        const { find, press, update } = await show(mounts.cookieConsent, { ...texts.cookieConsent, storageKey, categories, onSave, onOpenChange })
        const dialog = find<HTMLDialogElement>('dialog')
        expect(dialog.open).toBe(true)
        expect(find('.cookie-consent-policy').getAttribute('href')).toBe('/privacy')
        expect(find('.cookie-consent-accept').className.replace('accept', 'reject')).toBe(find('.cookie-consent-reject').className)
        await press('.cookie-consent-customize')
        expect(wording(host)).not.toMatch(latin)
        const video = find<HTMLInputElement>('[data-cookie-category="video"]')
        expect(video.checked).toBe(false)
        video.click()
        await update({ categories: structuredClone(categories) })
        expect(find<HTMLInputElement>('[data-cookie-category="video"]').checked).toBe(true)

        await press('.cookie-consent-save')
        expect(onSave.mock.calls).toEqual([[{ essential: true, video: true }, 'custom']])
        expect(readCookieConsent(storageKey)).toEqual({ essential: true, video: true })
        expect(dialog.open).toBe(false)
        expect(onOpenChange.mock.calls.map(call => call[0])).toEqual([false])
      })

      it.each([false, true])('blocks the page only when its owner wants that: %s', async modal => {
        const { find, press } = await show(mounts.cookieConsent, { defaultOpen: true, modal, value: { analytics: true } })
        expect(find('dialog').getAttribute('aria-modal')).toBe(String(modal))
        await press('.cookie-consent-customize')
        expect(find<HTMLInputElement>('[data-cookie-category="analytics"]').checked).toBe(true)
      })
    })

    describe('NotificationCenter', () => {
      const items = [
        { id: 'a', title: 'Коментар', group: 'Сьогодні' },
        { id: 'b', title: 'Згадка', group: 'Раніше', read: true, href: '/inbox/b' },
      ]
      const formats = { formatUnread: (count: number) => `нових ${count}`, formatNew: (count: number) => `Прийшло ${count}` }

      it('filters, and leaves the messages to its owner', async () => {
        const calls: unknown[] = []
        const log = (kind: string) => (...values: unknown[]) => { calls.push([kind, ...values]) }
        const { find, all, press, text, update, escape } = await show(mounts.notificationCenter, {
          ...texts.notificationCenter, ...formats, items, dismissible: true,
          onOpenChange: log('open'), onItemClick: log('item'), onMarkRead: log('read'), onMarkAllRead: log('all'), onDismiss: log('dismiss'),
        })
        const trigger = find('.notification-center-trigger')
        expect(trigger.getAttribute('aria-label')).toBe('Сповіщення, нових 1')
        await press('.notification-center-trigger')
        expect(all('[data-notif-item]')).toHaveLength(2)
        expect(find('[data-notif-item="b"] a').getAttribute('href')).toBe('/inbox/b')
        expect(wording(host)).not.toMatch(latin)

        await press('[data-notif-toggle-read="a"]')
        await press('[data-notif-dismiss="a"]')
        await press('.notification-center-mark-all')
        await press('[role="tab"]:last-of-type')
        expect(all('[data-notif-item]').map(node => node.dataset.notifItem)).toEqual(['a'])
        await update({ items: items.slice(1) })
        expect(host.textContent).toContain('Нових немає')
        await escape()
        expect(find('.notification-center-panel').hidden).toBe(true)
        expect(document.activeElement).toBe(trigger)
        expect(calls).toEqual([['open', true], ['read', 'a', true], ['dismiss', 'a'], ['all'], ['open', false]])
        expect(text('.notification-center-trigger')).not.toContain('1')
      })

      it('keeps the open list and focus when new messages come, and announces them', async () => {
        const { find, press, update } = await show(mounts.notificationCenter, { ...formats, items })
        await press('.notification-center-trigger')
        const button = find('[data-notif-toggle-read="b"]')
        button.focus()
        await update({ items: [{ id: 'c', title: 'Нова' }, ...items] })
        expect(document.activeElement).toBe(find('[data-notif-toggle-read="b"]'))
        vi.advanceTimersByTime(2000)
        expect(spoken()).toBe('Прийшло 1')
      })
    })

    describe('SwipeActions', () => {
      const actions = { leadingActions: [{ id: 'pin', label: 'Закріпити' }], trailingActions: [{ id: 'delete', label: 'Видалити', destructive: true }] }

      it('offers the same actions to a finger and in a menu', async () => {
        const onAction = vi.fn()
        const { find, all, press, update, flush } = await show(mounts.swipeActions, { ...texts.swipeActions, ...actions, threshold: 40, onAction })
        const content = find('.swipe-actions-content span')
        expect(content.textContent).toBe('Лист')
        expect(wording(host)).not.toMatch(latin)
        await press('.swipe-actions-menu-trigger')
        expect(all('[role="menuitem"]').map(node => node.textContent)).toEqual(['Закріпити', 'Видалити'])
        all('[role="menuitem"]')[0]!.click()

        const tray = find('.swipe-actions-trailing')
        Object.defineProperty(tray, 'offsetWidth', { value: 80 })
        pointerDrag(find('.swipe-actions-surface'), [[200, 20], [180, 20], [150, 20]])
        await flush()
        expect(tray.hasAttribute('inert')).toBe(false)
        await update({ trailingActions: structuredClone(actions.trailingActions) })
        expect(tray.hasAttribute('inert')).toBe(false)
        await press('.swipe-actions-trailing [data-swipe-action="delete"]')
        expect(onAction.mock.calls).toEqual([['pin', actions.leadingActions[0]], ['delete', actions.trailingActions[0]]])
        expect(find('.swipe-actions-content span')).toBe(content)
      })
    })

    describe('PullToRefresh', () => {
      it('refreshes with a pull or a button, and says how it went', async () => {
        const attempts = [deferred(), deferred()]
        const onRefresh = vi.fn(() => attempts[onRefresh.mock.calls.length - 1]!.promise)
        const { find, press, text, flush, update } = await show(mounts.pullToRefresh, { ...texts.pullToRefresh, threshold: 50, onRefresh })
        const row = find('.pull-to-refresh-content p')
        expect(row.textContent).toBe('Записи')
        expect(wording(host)).not.toMatch(latin)
        touchDrag(row, [[50, 10], [50, 40], [50, 200]])
        await update()
        await press('.pull-to-refresh-button')
        expect(onRefresh).toHaveBeenCalledOnce()
        expect(text('.pull-to-refresh-status')).toBe('Оновлюємо')
        await attempts[0]!.resolve()
        await flush()
        expect(text('.pull-to-refresh-status')).toBe('Оновлено')
        vi.advanceTimersByTime(2000)

        await press('.pull-to-refresh-button')
        await attempts[1]!.reject()
        await flush()
        expect(text('.pull-to-refresh-status')).toBe('Не вдалося оновити')
        expect(find('.pull-to-refresh-content p')).toBe(row)
      })
    })
  })
}
