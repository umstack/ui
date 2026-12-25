import type {
  CookieCategory,
  NotificationItem,
  SelectionBarAction,
  ShortcutGroup,
  SwipeActionItem,
} from '@umstack/core'
import { getLocale } from './i18n'

export function overlayDemoData() {
  const uk = getLocale() === 'uk'

  const notifications: NotificationItem[] = uk
    ? [
        { id: 'n1', title: 'Журнал оцінок оновлено', description: 'Олена Коваль додала оцінки за 3-й тиждень.', timestamp: '2 хв тому', group: 'Сьогодні', read: false },
        { id: 'n2', title: 'Новий студент на курсі', description: 'Тарас Шевченко записався на Алгебру.', timestamp: '18 хв тому', group: 'Сьогодні', read: false },
        { id: 'n3', title: 'Програму затверджено', description: 'Кафедра погодила план осені 2026.', timestamp: 'Вчора', group: 'Раніше', read: true },
      ]
    : [
        { id: 'n1', title: 'Gradebook updated', description: 'Olena Koval posted Week 3 grades.', timestamp: '2m ago', group: 'Today', read: false },
        { id: 'n2', title: 'New student joined', description: 'Taras Shevchenko enrolled in Algebra.', timestamp: '18m ago', group: 'Today', read: false },
        { id: 'n3', title: 'Syllabus approved', description: 'Department approved Fall 2026 plan.', timestamp: 'Yesterday', group: 'Earlier', read: true },
      ]

  const shortcuts: ShortcutGroup[] = uk
    ? [
        {
          title: 'Навігація',
          items: [
            { keys: 'mod+k', label: 'Відкрити палітру команд', description: 'Пошук дій і сторінок' },
            { keys: '?', label: 'Гарячі клавіші', description: 'Показати цей довідник' },
          ],
        },
        {
          title: 'Редагування',
          items: [
            { keys: 'mod+s', label: 'Зберегти чернетку' },
            { keys: 'escape', label: 'Закрити активне вікно' },
          ],
        },
      ]
    : [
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

  const selectionActions: SelectionBarAction[] = uk
    ? [
        { id: 'export', label: 'Експортувати' },
        { id: 'delete', label: 'Видалити', color: 'danger' },
      ]
    : [
        { id: 'export', label: 'Export' },
        { id: 'delete', label: 'Delete', color: 'danger' },
      ]

  const swipeLeading: SwipeActionItem[] = [
    { id: 'pin', label: uk ? 'Закріпити' : 'Pin', color: 'primary' },
  ]

  const swipeTrailing: SwipeActionItem[] = [
    { id: 'archive', label: uk ? 'В архів' : 'Archive', color: 'warning' },
    { id: 'delete', label: uk ? 'Видалити' : 'Delete', destructive: true },
  ]

  const cookieCategories: CookieCategory[] = uk
    ? [
        { id: 'essential', label: 'Необхідні', description: 'Потрібні для безпеки та базової роботи сайту.', required: true, defaultEnabled: true },
        { id: 'preferences', label: 'Налаштування', description: 'Запамʼятовують мову й тему.', defaultEnabled: false },
        { id: 'analytics', label: 'Аналітика', description: 'Допомагають покращувати сервіс.', defaultEnabled: false },
      ]
    : [
        { id: 'essential', label: 'Essential', description: 'Required for core site security and functionality.', required: true, defaultEnabled: true },
        { id: 'preferences', label: 'Preferences', description: 'Remembers language and display settings.', defaultEnabled: false },
        { id: 'analytics', label: 'Analytics', description: 'Helps us understand aggregate site usage.', defaultEnabled: false },
      ]

  return {
    uk,
    notifications,
    shortcuts,
    selectionActions,
    swipeLeading,
    swipeTrailing,
    cookieCategories,
  }
}
