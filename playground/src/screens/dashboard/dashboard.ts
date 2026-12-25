import type { ChartLabels } from '@umstack/core'
import { formatNumber, type LoadScreen, type ScreenLocale } from '../screen'

export type DashboardPeriod = 'week' | 'month' | 'year'

export interface DashboardNumbers {
  /** Compared with the period before, in percent. */
  students: { value: number; change: number }
  lessons: { value: number; change: number }
  /** Shares from 0 to 1. */
  completed: { value: number; change: number }
  categories: string[]
  visits: number[]
  finished: number[]
  formats: { online: number; campus: number; mixed: number }
}

export type DashboardData = Record<DashboardPeriod, DashboardNumbers>

export const dashboardTexts = {
  en: {
    title: 'Overview',
    subtitle: 'How your courses are doing.',
    emptyTitle: 'There are no numbers yet',
    emptyText: 'They appear after the first students start a course.',
    period: 'Period',
    periods: [{ value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }, { value: 'year', label: 'This year' }],
    students: 'Active students',
    lessons: 'Finished lessons',
    completed: 'Finished on time',
    visitsTitle: 'Visits',
    finishedTitle: 'Finished lessons by day or month',
    formatsTitle: 'Students by format',
    visits: 'Visits',
    finished: 'Lessons',
    formats: { online: 'Online', campus: 'On campus', mixed: 'Mixed' },
    change: (percent: string, up: boolean) => `${percent} ${up ? 'more' : 'less'} than before`,
  },
  uk: {
    title: 'Огляд',
    subtitle: 'Як справи у ваших курсів.',
    emptyTitle: 'Даних ще немає',
    emptyText: 'Вони з’являться, коли перші студенти почнуть навчання.',
    period: 'Період',
    periods: [{ value: 'week', label: 'Цей тиждень' }, { value: 'month', label: 'Цей місяць' }, { value: 'year', label: 'Цей рік' }],
    students: 'Активні студенти',
    lessons: 'Завершені уроки',
    completed: 'Завершено вчасно',
    visitsTitle: 'Відвідування',
    finishedTitle: 'Завершені уроки за днями або місяцями',
    formatsTitle: 'Студенти за форматом навчання',
    visits: 'Відвідування',
    finished: 'Уроки',
    formats: { online: 'Онлайн', campus: 'В аудиторії', mixed: 'Змішаний' },
    change: (percent: string, up: boolean) => `На ${percent} ${up ? 'більше' : 'менше'}, ніж раніше`,
  },
} satisfies Record<ScreenLocale, object>

/** Words that the charts add for people who cannot see them. */
export const chartLabels: Record<ScreenLocale, Partial<ChartLabels>> = {
  en: {},
  uk: {
    dataTable: 'Дані таблицею',
    empty: 'Немає даних',
    missing: 'Немає даних',
    category: 'Період',
    value: 'Значення',
    share: 'Частка',
    total: 'Усього',
    explore: 'Переглянути значення',
    summary: ({ min, max, total }) => total ? `Усього: ${total}` : `Від ${min ?? '–'} до ${max ?? '–'}`,
  },
}

const names = (locale: ScreenLocale, options: Intl.DateTimeFormatOptions, dates: Date[]) =>
  dates.map(date => new Intl.DateTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-GB', { ...options, timeZone: 'UTC' }).format(date))

export const loadDashboard: LoadScreen<DashboardData> = async locale => ({
  status: 'ready',
  data: {
    week: {
      students: { value: 342, change: 0.06 },
      lessons: { value: 1284, change: 0.12 },
      completed: { value: 0.82, change: -0.03 },
      // 21 December 2026 is a Monday.
      categories: names(locale, { weekday: 'short' }, Array.from({ length: 7 }, (_, day) => new Date(Date.UTC(2026, 11, 21 + day)))),
      visits: [210, 248, 231, 262, 240, 98, 76],
      finished: [190, 226, 214, 251, 233, 96, 74],
      formats: { online: 188, campus: 96, mixed: 58 },
    },
    month: {
      students: { value: 486, change: 0.09 },
      lessons: { value: 5310, change: 0.04 },
      completed: { value: 0.79, change: 0.02 },
      categories: ['1–7', '8–14', '15–21', '22–31'],
      visits: [1180, 1265, 1322, 1104],
      finished: [1290, 1406, 1448, 1166],
      formats: { online: 262, campus: 141, mixed: 83 },
    },
    year: {
      students: { value: 1920, change: 0.21 },
      lessons: { value: 48650, change: 0.17 },
      completed: { value: 0.76, change: 0.05 },
      categories: names(locale, { month: 'short' }, Array.from({ length: 12 }, (_, month) => new Date(Date.UTC(2026, month, 1)))),
      visits: [3200, 3850, 4100, 3900, 3600, 2100, 900, 1100, 4600, 5100, 5300, 4900],
      finished: [3600, 4200, 4550, 4300, 4000, 2300, 800, 1000, 5200, 6100, 6500, 6100],
      formats: { online: 1040, campus: 560, mixed: 320 },
    },
  },
})

const noNumbers: DashboardNumbers = {
  students: { value: 0, change: 0 }, lessons: { value: 0, change: 0 }, completed: { value: 0, change: 0 },
  categories: [], visits: [], finished: [], formats: { online: 0, campus: 0, mixed: 0 },
}
export const noDashboard: DashboardData = { week: noNumbers, month: noNumbers, year: noNumbers }

/** The cards and charts of one period, ready to show. */
export function describeDashboard(numbers: DashboardNumbers, locale: ScreenLocale) {
  const texts = dashboardTexts[locale]
  const percent = (value: number) => formatNumber(locale, Math.abs(value), { style: 'percent' })
  const card = (label: string, { value, change }: { value: number; change: number }, share = false) => ({
    label,
    value: share ? percent(value) : formatNumber(locale, value),
    trend: texts.change(percent(change), change >= 0),
    tone: change >= 0 ? 'success' as const : 'danger' as const,
  })
  return {
    cards: [card(texts.students, numbers.students), card(texts.lessons, numbers.lessons), card(texts.completed, numbers.completed, true)],
    visits: [{ name: texts.visits, values: numbers.visits }],
    finished: [{ name: texts.finished, values: numbers.finished }],
    formats: (['online', 'campus', 'mixed'] as const).map(format => ({ label: texts.formats[format], value: numbers.formats[format] })),
  }
}
