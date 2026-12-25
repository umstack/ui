import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pressEscape } from './support/native-dialog.js'
import { NotificationCenterController, type NotificationCenterOptions, type NotificationItem } from '../notification-center.js'

const controllers: NotificationCenterController[] = []

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  for (const controller of controllers.splice(0)) controller.disconnect()
  document.body.replaceChildren()
  vi.useRealTimers()
})

const items: NotificationItem[] = [
  { id: 'a', title: 'Новий коментар', group: 'Сьогодні', timestamp: '10:30', dateTime: '2026-12-25T10:30:00+02:00' },
  { id: 'b', title: 'Оцінка', group: 'Сьогодні', read: true },
  { id: 'c', title: 'Запрошення', group: 'Раніше' },
]

function mount(initial: Partial<NotificationCenterOptions> = {}) {
  const root = document.createElement('div')
  document.body.append(root)
  let options: NotificationCenterOptions = { items, ...initial }
  const controller = new NotificationCenterController(root, () => options)
  controllers.push(controller)
  controller.connect()
  const find = <T extends HTMLElement = HTMLButtonElement>(selector: string) => root.querySelector<T>(selector)!
  return {
    root, find,
    trigger: find('.notification-center-trigger'),
    panel: find('.notification-center-panel'),
    all: (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)],
    ids: () => [...root.querySelectorAll<HTMLElement>('[data-notif-item]')].map(node => node.dataset.notifItem),
    tab: (index: number) => root.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]!,
    control: (kind: 'dismiss' | 'toggle-read', id: string) => find(`[data-notif-${kind}="${id}"]`),
    update(next: Partial<NotificationCenterOptions> = {}) { options = { ...options, ...next }; controller.sync() },
  }
}

function spoken() {
  vi.advanceTimersByTime(2100)
  return document.querySelector('[data-um-announcer="polite"]')?.textContent ?? ''
}

describe('NotificationCenterController', () => {
  it('names the number of unread messages in the language of the application', () => {
    const { trigger, find, update } = mount({ triggerLabel: 'Сповіщення', formatUnread: count => `непрочитаних: ${count}` })
    expect(trigger.getAttribute('aria-label')).toBe('Сповіщення, непрочитаних: 2')
    expect(find('.notification-center-badge').textContent).toBe('2')
    update({ items: items.map(item => ({ ...item, read: true })) })
    expect(trigger.getAttribute('aria-label')).toBe('Сповіщення')
    expect(find('.notification-center-badge').hidden).toBe(true)
  })

  it('opens from the button and gives focus back to it', () => {
    const { trigger, panel, tab } = mount()
    trigger.click()
    expect(panel.hidden).toBe(false)
    expect(document.activeElement).toBe(tab(0))
    pressEscape()
    expect(panel.hidden).toBe(true)
    expect(document.activeElement).toBe(trigger)
  })

  it('links its tabs with the list and moves between them with the keyboard', () => {
    const { find, tab, ids } = mount({ defaultOpen: true })
    const list = find('[role="tabpanel"]')
    expect([...list.querySelectorAll('h3, h4, .notification-center-group-title')].map(node => node.textContent)).toEqual(['Сьогодні', 'Раніше'])
    expect(find('[role="tablist"]').getAttribute('aria-label')).toBe('Notifications')
    expect(tab(1).getAttribute('aria-controls')).toBe(list.id)
    tab(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(tab(1))
    expect(ids()).toEqual(['a', 'c'])
    expect(list.getAttribute('aria-labelledby')).toBe(tab(1).id)
  })

  it('names each control after its message, and says what is unread and when it came', () => {
    const { control, find, all } = mount({ dismissible: true, markReadLabel: 'Прочитано', dismissLabel: 'Прибрати', unreadLabel: 'Нове' })
    expect(control('toggle-read', 'a').getAttribute('aria-label')).toBe('Прочитано: Новий коментар')
    expect(control('dismiss', 'a').getAttribute('aria-label')).toBe('Прибрати: Новий коментар')
    expect(all('[data-notif-item="a"] .notification-center-hidden-text').map(node => node.textContent)).toEqual(['Нове'])
    expect(all('[data-notif-item="b"] .notification-center-hidden-text')).toHaveLength(0)
    expect(find<HTMLTimeElement & HTMLButtonElement>('time').dateTime).toBe('2026-12-25T10:30:00+02:00')
  })

  it('keeps focus after "mark all" and says it once', () => {
    const { find, ids, tab } = mount({ defaultOpen: true })
    tab(1).click()
    const markAll = find('.notification-center-mark-all')
    markAll.focus()
    markAll.click()
    expect(ids()).toEqual([])
    expect(document.activeElement).toBe(markAll)
    expect(spoken()).toBe('All notifications marked as read')
  })

  it('moves focus to the next message when one is dismissed, and to the filter after the last', () => {
    const { control, tab, ids } = mount({ defaultOpen: true, dismissible: true })
    for (const [id, next] of [['a', 'b'], ['c', 'b']] as const) {
      control('dismiss', id).focus()
      control('dismiss', id).click()
      expect(document.activeElement).toBe(control('dismiss', next))
    }
    control('dismiss', 'b').click()
    expect(ids()).toEqual([])
    expect(document.activeElement).toBe(tab(0))
  })

  it('moves focus on when a message read in the unread filter leaves the list', () => {
    const { control, tab } = mount({ defaultOpen: true })
    tab(1).click()
    control('toggle-read', 'a').focus()
    control('toggle-read', 'a').click()
    expect(document.activeElement).toBe(control('toggle-read', 'c'))
  })

  it('leaves the messages to an owner that handles them', () => {
    const onMarkRead = vi.fn()
    const onMarkAllRead = vi.fn()
    const onDismiss = vi.fn()
    const { control, find, ids, update } = mount({ defaultOpen: true, onMarkRead, onMarkAllRead, onDismiss })
    control('toggle-read', 'a').click()
    control('dismiss', 'a').click()
    find('.notification-center-mark-all').click()
    expect([onMarkRead.mock.calls, onMarkAllRead.mock.calls.length, onDismiss.mock.calls]).toEqual([[['a', true]], 1, [['a']]])
    expect(ids()).toEqual(['a', 'b', 'c'])
    expect(find('.notification-center-badge').textContent).toBe('2')
    update({ items: items.slice(1) })
    expect(find('.notification-center-badge').textContent).toBe('1')
  })

  it('follows the owner again when a message changed after it was marked here', () => {
    const { control, find, update } = mount({ defaultOpen: true })
    control('toggle-read', 'b').click()
    expect(find('.notification-center-badge').textContent).toBe('3')
    update({ items: items.map(item => item.id === 'b' ? { ...item, read: false } : item) })
    update({ items })
    expect(find('.notification-center-badge').textContent).toBe('2')
  })

  it('announces a burst of new messages once, and says nothing about the first load', () => {
    const { update } = mount({ formatNew: count => `Нових: ${count}` })
    expect(spoken()).toBe('')
    let next = items
    for (const id of ['d', 'e', 'f']) {
      next = [{ id, title: id }, ...next]
      update({ items: next })
      vi.advanceTimersByTime(300)
    }
    expect(document.querySelector('[data-um-announcer]')?.textContent ?? '').toBe('')
    expect(spoken()).toBe('Нових: 3')
  })

  it('keeps the list and the focused button when the owner renders again', () => {
    const { control, update } = mount({ defaultOpen: true, dismissible: true })
    const button = control('dismiss', 'b')
    button.focus()
    update({ items: structuredClone(items) })
    expect(document.activeElement).toBe(button)
    update({ items: [{ id: 'd', title: 'New' }, ...items] })
    expect(document.activeElement).toBe(control('dismiss', 'b'))
  })

  it('drops an unsafe address', () => {
    // eslint-disable-next-line no-script-url
    const { all } = mount({ items: [{ id: 'x', title: 'X', href: 'javascript:alert(1)' }, { id: 'y', title: 'Y', href: '/inbox/y' }] })
    expect(all('a').map(node => node.getAttribute('href'))).toEqual(['/inbox/y'])
  })
})
