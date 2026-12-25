import { countText, type LoadScreen, type ScreenLocale } from '../screen'

export type CourseStatus = 'open' | 'full' | 'draft'
export type CourseFormat = 'online' | 'campus'

export interface CourseRow {
  id: string
  name: string
  teacher: string
  status: CourseStatus
  format: CourseFormat
  starts: string
  students: number
}

export interface ListState {
  rows: CourseRow[]
  query: string
  status: CourseStatus | 'all'
  format: CourseFormat | 'all'
  page: number
}

export const listTexts = {
  en: {
    title: 'Courses',
    subtitle: 'Find a course and see how many people joined it.',
    emptyTitle: 'There are no courses yet',
    emptyText: 'A course appears here when a teacher creates it.',
    search: 'Search by course or teacher',
    clearSearch: 'Clear the search',
    status: 'Status',
    format: 'Format',
    statuses: { all: 'Any status', open: 'Open', full: 'Full', draft: 'Draft' },
    formats: { all: 'Any format', online: 'Online', campus: 'On campus' },
    columns: { name: 'Course', teacher: 'Teacher', status: 'Status', format: 'Format', starts: 'Starts', students: 'Students' },
    pages: 'Pages of the list',
    page: (page: number) => `Page ${page}`,
    previous: 'Previous page',
    next: 'Next page',
    noMatchTitle: 'Nothing matches',
    noMatchText: 'Try another word or remove the filters.',
    clear: 'Clear filters',
  },
  uk: {
    title: 'Курси',
    subtitle: 'Знайдіть курс і подивіться, скільки людей на ньому навчається.',
    emptyTitle: 'Курсів ще немає',
    emptyText: 'Курс з’явиться тут, щойно його створить викладач.',
    search: 'Пошук за курсом або викладачем',
    clearSearch: 'Очистити пошук',
    status: 'Стан',
    format: 'Формат',
    statuses: { all: 'Будь-який стан', open: 'Відкритий', full: 'Немає місць', draft: 'Чернетка' },
    formats: { all: 'Будь-який формат', online: 'Онлайн', campus: 'В аудиторії' },
    columns: { name: 'Курс', teacher: 'Викладач', status: 'Стан', format: 'Формат', starts: 'Початок', students: 'Студенти' },
    pages: 'Сторінки списку',
    page: (page: number) => `Сторінка ${page}`,
    previous: 'Попередня сторінка',
    next: 'Наступна сторінка',
    noMatchTitle: 'Нічого не знайдено',
    noMatchText: 'Спробуйте інше слово або приберіть фільтри.',
    clear: 'Очистити фільтри',
  },
} satisfies Record<ScreenLocale, object>

export const courseColors = { open: 'success', full: 'warning', draft: 'default' } as const

const pageSize = 5

export const loadList: LoadScreen<CourseRow[]> = async locale => {
  const names = locale === 'uk'
    ? ['Вступ до права', 'Основи статистики', 'Академічне письмо', 'Історія Європи', 'Бази даних', 'Макроекономіка', 'Психологія навчання', 'Вебдизайн', 'Лінійна алгебра', 'Екологія міста', 'Педагогічна практика', 'Аналіз даних']
    : ['Introduction to law', 'Basic statistics', 'Academic writing', 'History of Europe', 'Databases', 'Macroeconomics', 'Psychology of learning', 'Web design', 'Linear algebra', 'City ecology', 'Teaching practice', 'Data analysis']
  const teachers = locale === 'uk'
    ? ['Олена Коваль', 'Марко Левченко', 'Ірина Бондар']
    : ['Olena Koval', 'Marko Levchenko', 'Iryna Bondar']
  const statuses: CourseStatus[] = ['open', 'full', 'open', 'draft']
  return {
    status: 'ready',
    data: names.map((name, index) => {
      const status = statuses[index % statuses.length]!
      return {
        id: `course-${index + 1}`,
        name,
        teacher: teachers[index % teachers.length]!,
        status,
        format: index % 3 === 1 ? 'campus' : 'online',
        starts: `2027-02-${String(index + 1).padStart(2, '0')}T09:00:00Z`,
        students: status === 'draft' ? 0 : 12 + index * 3,
      }
    }),
  }
}

export function startList(rows: CourseRow[] = []): ListState {
  return { rows, query: '', status: 'all', format: 'all', page: 1 }
}

/** Any change of the search or a filter starts again from the first page. */
export function filterList(state: ListState, change: Partial<Pick<ListState, 'query' | 'status' | 'format'>>): ListState {
  return { ...state, ...change, page: 1 }
}

/** The rows of the open page and the number of all matches. */
export function visibleList(state: ListState): { rows: CourseRow[]; total: number; pages: number } {
  const words = state.query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const matches = state.rows.filter(row => {
    const text = `${row.name} ${row.teacher}`.toLocaleLowerCase()
    return words.every(word => text.includes(word))
      && (state.status === 'all' || row.status === state.status)
      && (state.format === 'all' || row.format === state.format)
  })
  const start = (state.page - 1) * pageSize
  return { rows: matches.slice(start, start + pageSize), total: matches.length, pages: Math.max(1, Math.ceil(matches.length / pageSize)) }
}

export function listCount(state: ListState, locale: ScreenLocale): string {
  const { total } = visibleList(state)
  return locale === 'uk'
    ? `Знайдено: ${countText('uk', total, { one: 'курс', few: 'курси', many: 'курсів', other: 'курсу' })}`
    : `${countText('en', total, { one: 'course', other: 'courses' })} found`
}

/** Labels for the page buttons. */
export function listPageLabel(locale: ScreenLocale): (value: number | string, page: number) => string {
  const texts = listTexts[locale]
  return value => value === 'previous' ? texts.previous : value === 'next' ? texts.next : texts.page(Number(value))
}
