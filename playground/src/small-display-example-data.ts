import { formatPlural } from '@umstack/core'
import type { ReactionBarLabels, ReactionItem, ReactionOption, SettingsListItem } from '@umstack/core'

export const sampleReactions: ReactionItem[] = [
  { id: 'thumbs-up', emoji: '👍', label: 'Thumbs up', count: 14, reacted: true, names: ['Olena', 'Marko'] },
  { id: 'heart', emoji: '❤️', label: 'Heart', count: 6, reacted: false },
  { id: 'rocket', emoji: '🚀', label: 'Rocket', count: 3, reacted: false },
]

export const availableReactionOptions: ReactionOption[] = [
  { id: 'thumbs-up', emoji: '👍', label: 'Thumbs up' },
  { id: 'heart', emoji: '❤️', label: 'Heart' },
  { id: 'rocket', emoji: '🚀', label: 'Rocket' },
  { id: 'party', emoji: '🎉', label: 'Celebrate' },
  { id: 'eyes', emoji: '👀', label: 'Looking' },
]

const reactionNamesUk: Record<string, string> = {
  'thumbs-up': 'Подобається', heart: 'Серце', rocket: 'Ракета', party: 'Свято', eyes: 'Дивлюся',
}
const translateReaction = <Item extends ReactionOption>(item: Item): Item => ({ ...item, label: reactionNamesUk[item.id] ?? item.label })
export const sampleReactionsUk: ReactionItem[] = sampleReactions
  .map(translateReaction)
  .map(item => item.names ? { ...item, names: ['Олена', 'Марко'] } : item)
export const availableReactionOptionsUk: ReactionOption[] = availableReactionOptions.map(translateReaction)

const reactionCountUk = ({ label, count }: ReactionItem) =>
  `${label}, ${formatPlural(count, { one: 'реакція', few: 'реакції', many: 'реакцій', other: 'реакції' }, { locale: 'uk' })}`
export const ukReactionLabels: ReactionBarLabels = {
  groupLabel: 'Реакції',
  addLabel: 'Додати реакцію',
  pickerLabel: 'Оберіть реакцію',
  itemLabel: reactionCountUk,
  addedAnnouncement: item => `Додано: ${reactionCountUk(item)}`,
  removedAnnouncement: item => `Прибрано: ${reactionCountUk(item)}`,
  reactedBy: (names, more, reacted) => new Intl.ListFormat('uk').format([
    ...(reacted ? ['Ви'] : []),
    ...names,
    ...(more > 0 ? [`ще ${formatPlural(more, { one: 'людина', few: 'людини', many: 'людей', other: 'людини' }, { locale: 'uk' })}`] : []),
  ]),
}

export const sampleSettingsItems: SettingsListItem[] = [
  {
    id: 'digest',
    label: 'Email summary',
    description: 'Send a daily digest of course updates.',
    checkedValue: 'Daily at 09:00',
    uncheckedValue: 'Off',
    checked: true,
    name: 'email_digest',
  },
  {
    id: 'reminders',
    label: 'Deadline reminders',
    description: 'Remind students 24 hours before submission closes.',
    checkedValue: '24 h before',
    uncheckedValue: 'Muted',
    checked: true,
    name: 'deadline_reminders',
  },
  {
    id: 'two-factor',
    label: 'Two-factor sign-in',
    description: 'Required by the university security policy.',
    value: 'Authenticator app',
    checked: true,
    readOnly: true,
    name: 'two_factor',
  },
  {
    id: 'plan',
    label: 'Workspace plan',
    description: 'Contact your administrator to change capacity.',
    value: 'Faculty · 250 seats',
    kind: 'value',
  },
]

export const sampleSettingsItemsUk: SettingsListItem[] = [
  {
    id: 'digest',
    label: 'Щоденний підсумок на пошту',
    description: 'Надсилати зведення оновлень курсу раз на день.',
    checkedValue: 'Щодня о 09:00',
    uncheckedValue: 'Вимкнено',
    checked: true,
    name: 'email_digest',
  },
  {
    id: 'reminders',
    label: 'Нагадування про дедлайни',
    description: 'Попереджати студентів за 24 години до закриття здачі.',
    checkedValue: 'За 24 год',
    uncheckedValue: 'Без сповіщень',
    checked: true,
    name: 'deadline_reminders',
  },
  {
    id: 'two-factor',
    label: 'Двофакторний вхід',
    description: 'Обов’язково за політикою безпеки університету.',
    value: 'Застосунок-автентифікатор',
    checked: true,
    readOnly: true,
    name: 'two_factor',
  },
  {
    id: 'plan',
    label: 'Тариф простору',
    description: 'Зверніться до адміністратора, щоб змінити ліміт.',
    value: 'Факультет · 250 місць',
    kind: 'value',
  },
]

export const ukErrorLabels = {
  '403': { badge: '403', title: 'Доступ заборонено', description: 'У вас немає дозволу на перегляд цієї сторінки.' },
  '404': { badge: '404', title: 'Сторінку не знайдено', description: 'Сторінка не існує або була переміщена.' },
  '500': { badge: '500', title: 'Помилка сервера', description: 'Сталася помилка на нашому боці. Спробуйте ще раз пізніше.' },
  offline: { badge: 'Офлайн', title: 'Немає з’єднання', description: 'Перевірте підключення до інтернету та повторіть спробу.' },
  referencePrefix: 'Код звернення:',
}

export function fixedRelativeTargets() {
  const now = Date.now()
  return {
    fiveMinutesAgo: new Date(now - 5 * 60_000).toISOString(),
    twoHoursAgo: new Date(now - 2 * 3_600_000).toISOString(),
    inThreeDays: new Date(now + 3 * 86_400_000).toISOString(),
    deadlineSoon: new Date(now + 1000 * (3 * 3600 + 24 * 60 + 18)).toISOString(),
    deadlineUrgent: new Date(now + 45_000).toISOString(),
  }
}
