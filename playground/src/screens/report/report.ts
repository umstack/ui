import type { ChartLabels } from '@umstack/core'
import { formatNumber, type LoadScreen, type ScreenLocale } from '../screen'

export interface ReportRow {
  id: string
  course: string
  students: number
  finished: number
  /** Average grade from 0 to 100. */
  grade: number
}

export interface ReportPeriod {
  value: string
  label: string
  rows: ReportRow[]
}

export interface ReportData {
  created: string
  periods: ReportPeriod[]
}

export const reportTexts = {
  en: {
    title: 'Course results',
    subtitle: 'Choose a period, then print the report or save it as a PDF.',
    emptyTitle: 'There is no report yet',
    emptyText: 'The first report is made at the end of a quarter.',
    period: 'Period',
    print: 'Print or save as PDF',
    heading: (period: string) => `Results of the courses, ${period}`,
    created: (date: string) => `Made on ${date}`,
    students: 'Students',
    finished: 'Finished',
    grade: 'Average grade',
    course: 'Course',
    total: 'Total',
    chart: 'Students who finished, by faculty',
    table: 'Results by course',
    faculties: ['Law', 'Economics', 'Humanities', 'Science'],
  },
  uk: {
    title: 'Результати курсів',
    subtitle: 'Виберіть період, а потім надрукуйте звіт або збережіть його як PDF.',
    emptyTitle: 'Звіту ще немає',
    emptyText: 'Перший звіт з’явиться наприкінці кварталу.',
    period: 'Період',
    print: 'Друкувати або зберегти PDF',
    heading: (period: string) => `Результати курсів, ${period}`,
    created: (date: string) => `Складено ${date}`,
    students: 'Студенти',
    finished: 'Завершили',
    grade: 'Середній бал',
    course: 'Курс',
    total: 'Усього',
    chart: 'Скільки студентів завершили курси, за факультетами',
    table: 'Результати за курсами',
    faculties: ['Право', 'Економіка', 'Гуманітарні науки', 'Природничі науки'],
  },
} satisfies Record<ScreenLocale, object>

/** Words that the chart adds for people who cannot see it. */
export const reportChartLabels: Record<ScreenLocale, Partial<ChartLabels>> = {
  en: { category: 'Faculty' },
  uk: {
    dataTable: 'Дані таблицею',
    empty: 'Немає даних',
    missing: 'Немає даних',
    category: 'Факультет',
    explore: 'Переглянути значення',
    summary: ({ min, max }) => `Від ${min ?? '–'} до ${max ?? '–'}`,
  },
}

const courseNames = {
  en: ['Introduction to law', 'Civil law', 'Labour law', 'Law of Europe', 'Legal writing', 'Human rights', 'Microeconomics', 'Macroeconomics', 'Accounting', 'Basic statistics', 'Finance', 'Marketing', 'History of Europe', 'Philosophy', 'Academic writing', 'Psychology of learning', 'Art of the city', 'Media and society', 'Linear algebra', 'Databases', 'Data analysis', 'City ecology', 'Physics', 'Web design'],
  uk: ['Вступ до права', 'Цивільне право', 'Трудове право', 'Право Європи', 'Юридичне письмо', 'Права людини', 'Мікроекономіка', 'Макроекономіка', 'Бухгалтерський облік', 'Основи статистики', 'Фінанси', 'Маркетинг', 'Історія Європи', 'Філософія', 'Академічне письмо', 'Психологія навчання', 'Мистецтво міста', 'Медіа та суспільство', 'Лінійна алгебра', 'Бази даних', 'Аналіз даних', 'Екологія міста', 'Фізика', 'Вебдизайн'],
}

export const loadReport: LoadScreen<ReportData> = async locale => {
  const rows = (shift: number): ReportRow[] => courseNames[locale].map((course, index) => {
    const students = 24 + ((index * 7 + shift * 5) % 23)
    return { id: `c${index}`, course, students, finished: students - ((index * 3 + shift) % 8), grade: 68 + ((index * 5 + shift * 3) % 24) }
  })
  return {
    status: 'ready',
    data: {
      created: '2026-12-24T09:00:00Z',
      periods: locale === 'uk'
        ? [{ value: 'q4', label: 'IV квартал 2026 року', rows: rows(1) }, { value: 'q3', label: 'III квартал 2026 року', rows: rows(0) }]
        : [{ value: 'q4', label: 'Q4 2026', rows: rows(1) }, { value: 'q3', label: 'Q3 2026', rows: rows(0) }],
    },
  }
}

export const noReport: ReportData = { created: '2026-01-01T00:00:00Z', periods: [] }

/** The chosen period, or the newest one. */
export function selectPeriod({ periods }: ReportData, value: string): ReportPeriod {
  return periods.find(period => period.value === value) ?? periods[0] ?? { value: '', label: '', rows: [] }
}

/** Totals, table cells and chart values of one period. */
export function describeReport({ rows }: ReportPeriod, locale: ScreenLocale) {
  const texts = reportTexts[locale]
  const sum = (key: 'students' | 'finished') => rows.reduce((total, row) => total + row[key], 0)
  const students = sum('students')
  // A course with more students counts for more.
  const grade = students ? rows.reduce((total, row) => total + row.grade * row.students, 0) / students : 0
  const number = (value: number) => formatNumber(locale, value, { maximumFractionDigits: 1 })
  const totals = { students: number(students), finished: number(sum('finished')), grade: number(grade) }
  const perFaculty = Math.max(1, Math.ceil(rows.length / texts.faculties.length))
  return {
    totals,
    cards: [
      { label: texts.students, value: totals.students },
      { label: texts.finished, value: totals.finished },
      { label: texts.grade, value: totals.grade },
    ],
    rows: rows.map(row => ({ id: row.id, course: row.course, students: number(row.students), finished: number(row.finished), grade: number(row.grade) })),
    series: [{
      name: texts.finished,
      values: texts.faculties.map((_, index) =>
        rows.slice(index * perFaculty, (index + 1) * perFaculty).reduce((total, row) => total + row.finished, 0)),
    }],
  }
}
