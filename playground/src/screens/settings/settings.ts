import type { LoadScreen, ScreenLocale } from '../screen'

export type SettingsTab = 'profile' | 'region' | 'privacy'

export interface SettingsValues {
  name: string
  email: string
  timeZone: string
  weekStart: string
  showProfile: boolean
  shareProgress: boolean
}

export interface SettingsState {
  saved: SettingsValues
  values: SettingsValues
  errors: { name?: string; email?: string }
  tab: SettingsTab
  message: string
}

export const settingsTexts = {
  en: {
    title: 'Settings',
    subtitle: 'Changes apply after you save them.',
    emptyTitle: 'There is nothing to set up yet',
    emptyText: 'Settings appear after you join a university.',
    tabsLabel: 'Groups of settings',
    tabs: { profile: 'Profile', region: 'Time and region', privacy: 'Privacy' },
    name: 'Full name',
    email: 'Email for messages',
    timeZone: 'Time zone',
    weekStart: 'First day of the week',
    showProfile: 'Show my profile to other students',
    shareProgress: 'Share my progress with my teachers',
    timeZones: [{ value: 'Europe/Kyiv', label: 'Kyiv' }, { value: 'Europe/Warsaw', label: 'Warsaw' }, { value: 'Europe/London', label: 'London' }],
    weekStarts: [{ value: 'monday', label: 'Monday' }, { value: 'sunday', label: 'Sunday' }],
    save: 'Save changes',
    discard: 'Discard changes',
    clean: 'All changes are saved',
    dirty: 'You have unsaved changes',
    errors: { name: 'Enter your name.', email: 'Enter an email such as name@example.com.' },
    saved: 'Your settings were saved.',
    discarded: 'Your changes were discarded.',
    nothing: 'There are no changes to save or discard.',
    fix: 'Correct the marked field, then save again.',
  },
  uk: {
    title: 'Налаштування',
    subtitle: 'Зміни почнуть діяти після збереження.',
    emptyTitle: 'Поки що нічого налаштовувати',
    emptyText: 'Налаштування з’являться, коли ви приєднаєтеся до університету.',
    tabsLabel: 'Групи налаштувань',
    tabs: { profile: 'Профіль', region: 'Час і регіон', privacy: 'Приватність' },
    name: 'Ім’я та прізвище',
    email: 'Пошта для повідомлень',
    timeZone: 'Часовий пояс',
    weekStart: 'Перший день тижня',
    showProfile: 'Показувати мій профіль іншим студентам',
    shareProgress: 'Показувати мій прогрес викладачам',
    timeZones: [{ value: 'Europe/Kyiv', label: 'Київ' }, { value: 'Europe/Warsaw', label: 'Варшава' }, { value: 'Europe/London', label: 'Лондон' }],
    weekStarts: [{ value: 'monday', label: 'Понеділок' }, { value: 'sunday', label: 'Неділя' }],
    save: 'Зберегти зміни',
    discard: 'Скасувати зміни',
    clean: 'Усі зміни збережено',
    dirty: 'Є незбережені зміни',
    errors: { name: 'Вкажіть своє ім’я.', email: 'Введіть адресу на зразок name@example.com.' },
    saved: 'Налаштування збережено.',
    discarded: 'Зміни скасовано.',
    nothing: 'Немає змін, які можна зберегти чи скасувати.',
    fix: 'Виправте позначене поле та збережіть ще раз.',
  },
} satisfies Record<ScreenLocale, object>

export const settingsTabs: SettingsTab[] = ['profile', 'region', 'privacy']

export const loadSettings: LoadScreen<SettingsValues> = async locale => ({
  status: 'ready',
  data: {
    name: locale === 'uk' ? 'Олена Коваль' : 'Olena Koval',
    email: 'olena@example.com',
    timeZone: 'Europe/Kyiv',
    weekStart: 'monday',
    showProfile: true,
    shareProgress: false,
  },
})

const noSettings: SettingsValues = { name: '', email: '', timeZone: '', weekStart: '', showProfile: false, shareProgress: false }

export function startSettings(values: SettingsValues = noSettings): SettingsState {
  return { saved: values, values, errors: {}, tab: 'profile', message: '' }
}

export function changeSettings(state: SettingsState, change: Partial<SettingsValues>): SettingsState {
  const errors = { ...state.errors }
  if ('name' in change) delete errors.name
  if ('email' in change) delete errors.email
  return { ...state, values: { ...state.values, ...change }, errors, message: '' }
}

export function hasUnsavedSettings({ saved, values }: SettingsState): boolean {
  return (Object.keys(saved) as (keyof SettingsValues)[]).some(key => saved[key] !== values[key])
}

/** Saves valid values. Otherwise it opens the section with the first problem. */
export function saveSettings(state: SettingsState, locale: ScreenLocale): SettingsState {
  const texts = settingsTexts[locale]
  if (!hasUnsavedSettings(state)) return { ...state, message: texts.nothing }
  const values = { ...state.values, name: state.values.name.trim(), email: state.values.email.trim() }
  const errors: SettingsState['errors'] = {}
  if (!values.name) errors.name = texts.errors.name
  if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = texts.errors.email
  if (errors.name || errors.email) return { ...state, errors, tab: 'profile', message: texts.fix }
  return { ...state, saved: values, values, errors, message: texts.saved }
}

export function discardSettings(state: SettingsState, locale: ScreenLocale): SettingsState {
  const texts = settingsTexts[locale]
  if (!hasUnsavedSettings(state)) return { ...state, message: texts.nothing }
  return { ...state, values: state.saved, errors: {}, message: texts.discarded }
}
