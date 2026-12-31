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
} from '@umstack/web'
import { getLocale } from './i18n'
import { sampleNotifications, sampleShortcuts } from './overlays-sample-data'
import { mountRemixOverlayDemo, type OverlayDemoKind } from './remix-overlays'
import { section, showcase } from './showcase'

function attachRemix(container: HTMLElement, selector: string, kind: OverlayDemoKind): () => void {
  const target = container.querySelector<HTMLElement>(selector)
  if (!target) return () => {}
  return mountRemixOverlayDemo(target, kind)
}

export function confirmPopoverPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Підтвердження біля кнопки' : 'Confirmation bubble next to button', `
      <um-confirm-popover
        id="cp-web"
        title="${uk ? 'Видалити чернетку курсу?' : 'Delete course draft?'}"
        description="${uk ? 'Чернетку не можна буде відновити.' : 'Draft changes cannot be recovered.'}"
        confirm-label="${uk ? 'Видалити' : 'Delete'}"
        cancel-label="${uk ? 'Скасувати' : 'Cancel'}"
      >
        <button type="button" class="showcase__trigger">${uk ? 'Видалити чернетку' : 'Delete draft'}</button>
      </um-confirm-popover>
      <output id="cp-out" aria-live="polite">${uk ? 'Натисніть кнопку для підтвердження' : 'Click button to confirm'}</output>
    `),
    section('Remix', '<div id="remix-confirm-popover"></div>'),
  )
  const el = c.querySelector<UmConfirmPopover>('#cp-web')!
  const out = c.querySelector('#cp-out')!
  el.onConfirm = () => { out.textContent = uk ? 'Чернетку видалено' : 'Draft deleted' }
  el.onCancel = () => { out.textContent = uk ? 'Скасовано' : 'Cancelled' }
  return attachRemix(c, '#remix-confirm-popover', 'confirm-popover')
}

export function selectionBarPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Панель дій для вибраних рядків' : 'Bulk selection bar', `
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="button" id="sb-add" class="showcase__trigger">${uk ? 'Додати рядок' : 'Select another row'}</button>
        <button type="button" id="sb-reset" class="showcase__trigger">${uk ? 'Скинути (0)' : 'Reset (0)'}</button>
      </div>
      <um-selection-bar id="sb-web" count="3" total="12" placement="inline"
        label="${uk ? 'Дії з вибраними рядками' : 'Actions for selected rows'}"
        clear-label="${uk ? 'Очистити вибір' : 'Clear selection'}"
        select-all-label="${uk ? 'Вибрати всі' : 'Select all'}"
      ></um-selection-bar>
      <output id="sb-out" aria-live="polite">${uk ? 'Вибрано 3 рядки' : '3 rows selected'}</output>
    `),
    section('Remix', '<div id="remix-selection-bar"></div>'),
  )
  const el = c.querySelector<UmSelectionBar>('#sb-web')!
  const out = c.querySelector('#sb-out')!
  el.actions = [
    { id: 'archive', label: uk ? 'Архівувати' : 'Archive' },
    { id: 'delete', label: uk ? 'Видалити' : 'Delete', color: 'danger' },
  ]
  if (uk) el.formatCount = (n, total) => `Вибрано ${n} із ${total ?? n}`
  el.onAction = id => { out.textContent = uk ? `Виконано дію: ${id}` : `Ran action: ${id}` }
  el.onClear = () => { el.count = 0; out.textContent = uk ? 'Вибір очищено' : 'Selection cleared' }
  el.onSelectAll = () => { el.count = 12; out.textContent = uk ? 'Вибрано всі 12 рядків' : 'Selected all 12 rows' }
  c.querySelector('#sb-add')!.addEventListener('click', () => {
    el.count = Math.min(12, el.count + 1)
    out.textContent = uk ? `Вибрано ${el.count}` : `${el.count} selected`
  })
  c.querySelector('#sb-reset')!.addEventListener('click', () => {
    el.count = 0
    out.textContent = uk ? 'Нічого не вибрано' : 'None selected'
  })
  return attachRemix(c, '#remix-selection-bar', 'selection-bar')
}

export function unsavedChangesBarPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Незбережені зміни' : 'Unsaved changes prompt', `
      <button type="button" id="uc-dirty" class="showcase__trigger">${uk ? 'Змінити форму' : 'Edit form'}</button>
      <um-unsaved-changes-bar id="uc-web" dirty placement="inline"
        label="${uk ? 'Незбережені зміни' : 'Unsaved changes'}"
        saving-label="${uk ? 'Збереження…' : 'Saving…'}"
        saved-label="${uk ? 'Зміни збережено' : 'Changes saved'}"
        failed-label="${uk ? 'Не вдалося зберегти. Спробуйте ще раз.' : 'Could not save. Try again.'}"
        message="${uk ? 'У вас є незбережені зміни' : 'You have unsaved changes'}"
        save-label="${uk ? 'Зберегти зміни' : 'Save changes'}"
        discard-label="${uk ? 'Скасувати' : 'Discard'}"
      ></um-unsaved-changes-bar>
      <output id="uc-out" aria-live="polite">${uk ? 'Є незбережені правки' : 'Unsaved edits pending'}</output>
    `),
    section('Remix', '<div id="remix-unsaved-bar"></div>'),
  )
  const el = c.querySelector<UmUnsavedChangesBar>('#uc-web')!
  const out = c.querySelector('#uc-out')!
  el.onSave = () => { el.dirty = false; out.textContent = uk ? 'Зміни збережено' : 'Changes saved' }
  el.onDiscard = () => { el.dirty = false; out.textContent = uk ? 'Зміни скасовано' : 'Changes discarded' }
  c.querySelector('#uc-dirty')!.addEventListener('click', () => {
    el.dirty = true
    out.textContent = uk ? 'Є незбережені правки' : 'Unsaved edits pending'
  })
  return attachRemix(c, '#remix-unsaved-bar', 'unsaved-changes-bar')
}

export function connectionBarPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Стан зʼєднання' : 'Connection status transitions', `
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="button" id="cb-off" class="showcase__trigger">${uk ? 'Немає зʼєднання' : 'Simulate offline'}</button>
        <button type="button" id="cb-rec" class="showcase__trigger">${uk ? 'Повторне підключення' : 'Reconnecting'}</button>
        <button type="button" id="cb-on" class="showcase__trigger">${uk ? 'Онлайн' : 'Back online'}</button>
      </div>
      <um-connection-bar id="cb-web" status="offline" placement="inline"
        dismiss-label="${uk ? 'Закрити' : 'Dismiss'}"
        offline-message="${uk ? 'Немає зʼєднання з інтернетом. Зміни можуть не зберегтися.' : 'No internet connection. Changes may not be saved.'}"
        reconnecting-message="${uk ? 'Повторне підключення…' : 'Reconnecting…'}"
        online-message="${uk ? 'Зʼєднання відновлено' : 'Back online'}"
        retry-label="${uk ? 'Повторити' : 'Retry'}"
      ></um-connection-bar>
    `),
    section('Remix', '<div id="remix-connection-bar"></div>'),
  )
  const el = c.querySelector<UmConnectionBar>('#cb-web')!
  el.onRetry = () => el.setAttribute('status', 'reconnecting')
  c.querySelector('#cb-off')!.addEventListener('click', () => el.setAttribute('status', 'offline'))
  c.querySelector('#cb-rec')!.addEventListener('click', () => el.setAttribute('status', 'reconnecting'))
  c.querySelector('#cb-on')!.addEventListener('click', () => el.setAttribute('status', 'online'))
  return attachRemix(c, '#remix-connection-bar', 'connection-bar')
}

export function shortcutSheetPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Довідник гарячих клавіш (?)' : 'Keyboard shortcuts sheet (?)', `
      <button type="button" id="ss-open" class="showcase__trigger">${uk ? 'Відкрити гарячі клавіші (або натисніть ?)' : 'Open shortcuts (or press ?)'}</button>
      <um-shortcut-sheet id="ss-web"
        empty-content="${uk ? 'Нічого не знайдено' : 'No shortcuts found'}"
        label="${uk ? 'Гарячі клавіші' : 'Keyboard shortcuts'}"
        search-placeholder="${uk ? 'Фільтрувати комбінації…' : 'Filter shortcuts…'}"
        close-label="${uk ? 'Закрити' : 'Close'}"
      ></um-shortcut-sheet>
    `),
    section('Remix', '<div id="remix-shortcut-sheet"></div>'),
  )
  const el = c.querySelector<UmShortcutSheet>('#ss-web')!
  el.groups = uk
    ? [
        { title: 'Навігація', items: [{ keys: 'mod+k', label: 'Палітра команд' }, { keys: '?', label: 'Гарячі клавіші' }] },
        { title: 'Редагування', items: [{ keys: 'mod+s', label: 'Зберегти чернетку' }, { keys: 'escape', label: 'Закрити накладку' }] },
      ]
    : sampleShortcuts
  if (uk) el.formatResults = count => `Знайдено: ${count}`
  c.querySelector('#ss-open')!.addEventListener('click', () => { el.open = true })
  return attachRemix(c, '#remix-shortcut-sheet', 'shortcut-sheet')
}

export function sessionWarningPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Попередження про завершення сесії' : 'Session expiry countdown', `
      <button type="button" id="sw-open" class="showcase__trigger">${uk ? 'Показати попередження сесії' : 'Open session warning'}</button>
      <um-session-warning id="sw-web" remaining-seconds="45"
        failed-label="${uk ? 'Не вдалося. Спробуйте ще раз.' : 'That did not work. Try again.'}"
        title="${uk ? 'Сесія незабаром завершиться' : 'Your session is about to expire'}"
        description="${uk ? 'Ви будете виведені із системи через неактивність.' : 'You will be signed out soon due to inactivity.'}"
        stay-signed-in-label="${uk ? 'Залишитися в системі' : 'Stay signed in'}"
        sign-out-label="${uk ? 'Вийти' : 'Sign out'}"
      ></um-session-warning>
      <output id="sw-out" aria-live="polite">${uk ? 'Очікування' : 'Idle'}</output>
    `),
    section('Remix', '<div id="remix-session-warning"></div>'),
  )
  const el = c.querySelector<UmSessionWarning>('#sw-web')!
  const out = c.querySelector('#sw-out')!
  if (uk) el.formatAnnouncement = seconds => `Залишилося секунд: ${seconds}`
  el.onExtend = () => { el.open = false; out.textContent = uk ? 'Сесію продовжено' : 'Session extended' }
  el.onSignOut = () => { el.open = false; out.textContent = uk ? 'Вихід виконано' : 'Signed out' }
  el.onExpire = () => { el.open = false; out.textContent = uk ? 'Сесія завершилася' : 'Session expired' }
  c.querySelector('#sw-open')!.addEventListener('click', () => { el.open = true })
  return attachRemix(c, '#remix-session-warning', 'session-warning')
}

export function cookieConsentPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Вибір файлів cookie з рівними кнопками' : 'Cookie choice window with equal buttons', `
      <button type="button" id="cc-open" class="showcase__trigger">${uk ? 'Відкрити налаштування cookie' : 'Open cookie consent'}</button>
      <um-cookie-consent id="cc-web" modal default-open="false"
        title="${uk ? 'Налаштування файлів cookie' : 'Cookie preferences'}"
        description="${uk ? 'Оберіть, які файли cookie дозволити. Обовʼязкові cookie завжди ввімкнені.' : 'Choose which cookies you allow. Essential cookies stay on so the site works.'}"
        accept-all-label="${uk ? 'Прийняти всі' : 'Accept all'}"
        reject-all-label="${uk ? 'Відхилити всі' : 'Reject all'}"
        customize-label="${uk ? 'Налаштувати' : 'Customize'}"
        save-label="${uk ? 'Зберегти вибір' : 'Save preferences'}"
      ></um-cookie-consent>
      <output id="cc-out" aria-live="polite">${uk ? 'Вибір ще не зроблено' : 'No choice yet'}</output>
    `),
    section('Remix', '<div id="remix-cookie-consent"></div>'),
  )
  const el = c.querySelector<UmCookieConsent>('#cc-web')!
  const out = c.querySelector('#cc-out')!
  if (uk) {
    el.categories = [
      { id: 'essential', label: 'Обовʼязкові', description: 'Без них сайт не працює.', required: true },
      { id: 'preferences', label: 'Налаштування', description: 'Памʼятають мову та вигляд сайту.' },
      { id: 'analytics', label: 'Аналітика', description: 'Показують, як люди користуються сайтом.' },
      { id: 'marketing', label: 'Реклама', description: 'Вимірюють рекламні кампанії.' },
    ]
  }
  el.onSave = (_prefs, choice) => {
    el.removeAttribute('open')
    out.textContent = uk ? `Збережено: ${choice}` : `Saved choice: ${choice}`
  }
  c.querySelector('#cc-open')!.addEventListener('click', () => el.setAttribute('open', ''))
  return attachRemix(c, '#remix-cookie-consent', 'cookie-consent')
}

export function notificationCenterPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Центр сповіщень' : 'Notification centre', `
      <um-notification-center id="nc-web" dismissible
        trigger-label="${uk ? 'Сповіщення' : 'Notifications'}"
        mark-read-label="${uk ? 'Позначити прочитаним' : 'Mark as read'}"
        mark-unread-label="${uk ? 'Позначити непрочитаним' : 'Mark as unread'}"
        dismiss-label="${uk ? 'Прибрати' : 'Dismiss'}"
        empty-label="${uk ? 'Сповіщень немає' : 'No notifications'}"
        empty-unread-label="${uk ? 'Усе прочитано' : 'You are all caught up'}"
        marked-all-announcement="${uk ? 'Усі сповіщення прочитано' : 'All notifications marked as read'}"
        title="${uk ? 'Сповіщення' : 'Notifications'}"
        all-label="${uk ? 'Усі' : 'All'}"
        unread-label="${uk ? 'Непрочитані' : 'Unread'}"
        mark-all-read-label="${uk ? 'Прочитати всі' : 'Mark all as read'}"
      ></um-notification-center>
      <output id="nc-out" aria-live="polite"></output>
    `),
    section('Remix', '<div id="remix-notification-center"></div>'),
  )
  const el = c.querySelector<UmNotificationCenter>('#nc-web')!
  const out = c.querySelector('#nc-out')!
  let items = uk
    ? [
        { id: 'n1', title: 'Оновлено журнал оцінок', description: 'Олена Коваль виставила оцінки за тиждень 3.', timestamp: '2 хв тому', group: 'Сьогодні', read: false },
        { id: 'n2', title: 'Новий студент у курсі', description: 'Тарас Шевченко приєднався до курсу Алгебри.', timestamp: '18 хв тому', group: 'Сьогодні', read: false },
        { id: 'n3', title: 'Силабус затверджено', description: 'Кафедра затвердила навчальний план.', timestamp: 'Вчора', group: 'Раніше', read: true },
      ]
    : sampleNotifications.map(i => ({ ...i }))
  const sync = () => {
    el.items = items
    const unread = items.filter(i => !i.read).length
    out.textContent = uk ? `Непрочитаних: ${unread}` : `${unread} unread`
  }
  if (uk) {
    el.formatUnread = count => `Непрочитаних: ${count}`
    el.formatNew = count => `Нових сповіщень: ${count}`
  }
  el.onMarkRead = (id, read) => { items = items.map(i => i.id === id ? { ...i, read } : i); sync() }
  el.onMarkAllRead = () => { items = items.map(i => ({ ...i, read: true })); sync() }
  el.onDismiss = id => { items = items.filter(i => i.id !== id); sync() }
  sync()
  return attachRemix(c, '#remix-notification-center', 'notification-center')
}

export function swipeActionsPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Дії свайпом і меню' : 'Swipe actions with accessible menu', `
      <div style="max-inline-size:28rem;display:grid;gap:0.5rem">
        <um-swipe-actions id="sa-web" menu-label="${uk ? 'Дії: Домашнє завдання №4 з алгебри' : 'Actions for Algebra homework #4'}">
          <div>
            <strong>${uk ? 'Домашнє завдання №4 з алгебри' : 'Algebra homework #4'}</strong>
            <div style="font-size:0.875rem;color:var(--um-foreground-600)">${uk ? 'Проведіть рядок або відкрийте меню ⋮' : 'Swipe row horizontally or open the ⋮ menu'}</div>
          </div>
        </um-swipe-actions>
        <output id="sa-out" aria-live="polite">${uk ? 'Дій ще не виконано' : 'No action yet'}</output>
      </div>
    `),
    section('Remix', '<div id="remix-swipe-actions"></div>'),
  )
  const el = c.querySelector<UmSwipeActions>('#sa-web')!
  const out = c.querySelector('#sa-out')!
  el.leadingActions = [{ id: 'pin', label: uk ? 'Закріпити' : 'Pin', color: 'primary' }]
  el.trailingActions = [
    { id: 'archive', label: uk ? 'Архів' : 'Archive', color: 'warning' },
    { id: 'delete', label: uk ? 'Видалити' : 'Delete', destructive: true },
  ]
  el.onAction = (id, action) => { out.textContent = uk ? `Виконано: ${action.label}` : `Ran: ${action.label} (${id})` }
  return attachRemix(c, '#remix-swipe-actions', 'swipe-actions')
}

export function pullToRefreshPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Потягніть вниз для оновлення' : 'Pull down to refresh', `
      <div style="max-inline-size:28rem;display:grid;gap:0.5rem">
        <um-pull-to-refresh id="ptr-web" show-refresh-button
          pull-label="${uk ? 'Потягніть вниз для оновлення' : 'Pull down to refresh'}"
          release-label="${uk ? 'Відпустіть для оновлення' : 'Release to refresh'}"
          refreshing-label="${uk ? 'Оновлення…' : 'Refreshing…'}"
          complete-label="${uk ? 'Оновлено' : 'Content updated'}"
          refresh-button-label="${uk ? 'Оновити' : 'Refresh'}"
        >
          <div style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium)">
            ${uk ? 'Стрічка оголошень курсу. Потягніть вниз або натисніть «Оновити».' : 'Course announcements feed. Drag down or activate the Refresh button.'}
          </div>
        </um-pull-to-refresh>
        <output id="ptr-out" aria-live="polite">${uk ? 'Оновлень: 0' : 'Refreshes: 0'}</output>
      </div>
    `),
    section('Remix', '<div id="remix-pull-to-refresh"></div>'),
  )
  const el = c.querySelector<UmPullToRefresh>('#ptr-web')!
  const out = c.querySelector('#ptr-out')!
  let count = 0
  el.onRefresh = async () => {
    await new Promise(resolve => setTimeout(resolve, 250))
    count++
    out.textContent = uk ? `Оновлень: ${count}` : `Refreshes: ${count}`
  }
  return attachRemix(c, '#remix-pull-to-refresh', 'pull-to-refresh')
}
