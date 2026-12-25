import type { LoadScreen, ScreenLocale } from '../screen'

export type Topic = 'tasks' | 'grades' | 'messages' | 'news' | 'security'
export type Channel = 'email' | 'push' | 'digest'

export interface NotificationValues {
  paused: boolean
  topics: Record<Topic, Record<Channel, boolean>>
  digest: 'off' | 'daily' | 'weekly'
  quiet: boolean
  quietFrom: string
  quietTo: string
}

export interface NotificationsState {
  saved: NotificationValues
  values: NotificationValues
  error: string
  message: string
}

export const topics: Topic[] = ['tasks', 'grades', 'messages', 'news', 'security']
export const channels: Channel[] = ['email', 'push', 'digest']

export const notificationsTexts = {
  en: {
    title: 'Notifications',
    subtitle: 'Choose what we tell you about and where.',
    emptyTitle: 'There is nothing to set up yet',
    emptyText: 'Choices appear after you join a course.',
    pause: 'Pause all notifications',
    pauseHint: 'Your choices stay as they are. Security messages still arrive.',
    table: 'Notifications by type and channel',
    topic: 'About',
    topics: { tasks: 'New tasks', grades: 'Grades', messages: 'Messages', news: 'News of the university', security: 'Sign-in and security' },
    channels: { email: 'Email', push: 'On this device', digest: 'Summary' },
    cell: (topic: string, channel: string) => `${topic}: ${channel}`,
    digest: 'Summary by email',
    digestOptions: [{ value: 'off', label: 'Do not send' }, { value: 'daily', label: 'Every day' }, { value: 'weekly', label: 'Every Monday' }],
    quiet: 'Quiet hours on this device',
    quietFrom: 'From',
    quietTo: 'Until',
    quietError: 'Choose two different times.',
    save: 'Save changes',
    defaults: 'Restore the defaults',
    dirty: 'You have unsaved changes',
    clean: 'All changes are saved',
    saved: 'Your choices were saved.',
    nothing: 'There are no changes to save.',
    restored: 'The defaults are back. Save to use them.',
  },
  uk: {
    title: 'Сповіщення',
    subtitle: 'Виберіть, про що і де вас повідомляти.',
    emptyTitle: 'Поки що нічого налаштовувати',
    emptyText: 'Параметри з’являться, коли ви приєднаєтеся до курсу.',
    pause: 'Призупинити всі сповіщення',
    pauseHint: 'Ваш вибір збережеться. Повідомлення про безпеку надходитимуть і далі.',
    table: 'Сповіщення за темами та каналами',
    topic: 'Тема',
    topics: { tasks: 'Нові завдання', grades: 'Оцінки', messages: 'Повідомлення', news: 'Новини університету', security: 'Вхід і безпека' },
    channels: { email: 'Пошта', push: 'На цьому пристрої', digest: 'Підсумок' },
    cell: (topic: string, channel: string) => `${topic}: ${channel}`,
    digest: 'Підсумок поштою',
    digestOptions: [{ value: 'off', label: 'Не надсилати' }, { value: 'daily', label: 'Щодня' }, { value: 'weekly', label: 'Щопонеділка' }],
    quiet: 'Тихі години на цьому пристрої',
    quietFrom: 'Від',
    quietTo: 'До',
    quietError: 'Виберіть два різні часи.',
    save: 'Зберегти зміни',
    defaults: 'Відновити типові',
    dirty: 'Є незбережені зміни',
    clean: 'Усі зміни збережено',
    saved: 'Ваш вибір збережено.',
    nothing: 'Немає змін, які треба зберегти.',
    restored: 'Повернуто типові налаштування. Збережіть, щоб вони почали діяти.',
  },
} satisfies Record<ScreenLocale, object>

export const defaultNotifications: NotificationValues = {
  paused: false,
  topics: {
    tasks: { email: true, push: true, digest: true },
    grades: { email: true, push: true, digest: false },
    messages: { email: false, push: true, digest: true },
    news: { email: false, push: false, digest: true },
    security: { email: true, push: true, digest: false },
  },
  digest: 'weekly',
  quiet: false,
  quietFrom: '22:00',
  quietTo: '08:00',
}

export const loadNotifications: LoadScreen<NotificationValues> = async () => ({
  status: 'ready',
  data: { ...defaultNotifications, topics: { ...defaultNotifications.topics, news: { email: true, push: false, digest: true } } },
})

export function startNotifications(values = defaultNotifications): NotificationsState {
  return { saved: values, values, error: '', message: '' }
}

export function changeNotifications(state: NotificationsState, change: Partial<NotificationValues>): NotificationsState {
  return { ...state, values: { ...state.values, ...change }, error: '', message: '' }
}

export function changeTopic(state: NotificationsState, topic: Topic, channel: Channel, on: boolean): NotificationsState {
  const { topics: current } = state.values
  return changeNotifications(state, { topics: { ...current, [topic]: { ...current[topic], [channel]: on } } })
}

/** A locked switch keeps its value, so nothing is lost when it opens again. */
export function isTopicLocked(values: NotificationValues, topic: Topic, channel: Channel): boolean {
  if (topic === 'security') return true
  return values.paused || (channel === 'digest' && values.digest === 'off')
}

export function hasUnsavedNotifications({ saved, values }: NotificationsState): boolean {
  return saved.paused !== values.paused || saved.digest !== values.digest || saved.quiet !== values.quiet
    || saved.quietFrom !== values.quietFrom || saved.quietTo !== values.quietTo
    || topics.some(topic => channels.some(channel => saved.topics[topic][channel] !== values.topics[topic][channel]))
}

export function saveNotifications(state: NotificationsState, locale: ScreenLocale): NotificationsState {
  const texts = notificationsTexts[locale]
  const { quiet, quietFrom, quietTo } = state.values
  if (!hasUnsavedNotifications(state)) return { ...state, message: texts.nothing }
  if (quiet && (!quietFrom || !quietTo || quietFrom === quietTo)) return { ...state, error: texts.quietError, message: '' }
  return { ...state, saved: state.values, error: '', message: texts.saved }
}

export function restoreNotifications(state: NotificationsState, locale: ScreenLocale): NotificationsState {
  return { ...state, values: defaultNotifications, error: '', message: notificationsTexts[locale].restored }
}
