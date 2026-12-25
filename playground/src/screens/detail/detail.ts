import type { LoadScreen, ScreenLocale } from '../screen'

export type DetailTab = 'overview' | 'history' | 'notes'

export interface CourseEvent {
  id: string
  text: string
  author: string
  date: string
}

export interface CourseDetail {
  name: string
  code: string
  teacher: string
  room: string
  starts: string
  students: number
  published: boolean
  history: CourseEvent[]
  notes: CourseEvent[]
}

export interface DetailState {
  course: CourseDetail
  tab: DetailTab
  draft: string
  error: string
  message: string
}

export const detailTexts = {
  en: {
    title: 'Course details',
    subtitle: 'What the course is, what changed, and notes for your team.',
    emptyTitle: 'This course was not found',
    emptyText: 'It may have been moved or deleted.',
    home: 'Home',
    courses: 'Courses',
    published: 'Published',
    hidden: 'Hidden from students',
    publish: 'Publish the course',
    hide: 'Hide from students',
    tabs: { overview: 'Overview', history: 'History', notes: 'Notes' },
    tabsLabel: 'Parts of the course',
    fields: { code: 'Code', teacher: 'Teacher', room: 'Room', starts: 'Starts', students: 'Students' },
    note: 'New note',
    addNote: 'Add the note',
    noteError: 'Write something first.',
    noteAdded: 'The note was added.',
    noNotes: 'There are no notes yet.',
    you: 'You',
    didPublish: 'Published the course',
    didHide: 'Hid the course from students',
    nowPublished: 'The course is published. Students can see it.',
    nowHidden: 'The course is hidden. Only your team can see it.',
  },
  uk: {
    title: 'Сторінка курсу',
    subtitle: 'Опис курсу, історія змін і нотатки для вашої команди.',
    emptyTitle: 'Курс не знайдено',
    emptyText: 'Можливо, його перенесли або видалили.',
    home: 'Головна',
    courses: 'Курси',
    published: 'Опубліковано',
    hidden: 'Прихований від студентів',
    publish: 'Опублікувати курс',
    hide: 'Приховати від студентів',
    tabs: { overview: 'Огляд', history: 'Історія', notes: 'Нотатки' },
    tabsLabel: 'Розділи курсу',
    fields: { code: 'Код', teacher: 'Викладач', room: 'Аудиторія', starts: 'Початок', students: 'Студенти' },
    note: 'Нова нотатка',
    addNote: 'Додати нотатку',
    noteError: 'Спочатку напишіть текст.',
    noteAdded: 'Нотатку додано.',
    noNotes: 'Нотаток ще немає.',
    you: 'Ви',
    didPublish: 'Курс опубліковано',
    didHide: 'Курс приховано від студентів',
    nowPublished: 'Курс опубліковано. Студенти вже бачать його.',
    nowHidden: 'Курс приховано. Його бачить лише ваша команда.',
  },
} satisfies Record<ScreenLocale, object>

export const detailTabs: DetailTab[] = ['overview', 'history', 'notes']

export const loadDetail: LoadScreen<CourseDetail> = async locale => {
  const uk = locale === 'uk'
  const olena = uk ? 'Олена Коваль' : 'Olena Koval'
  const marko = uk ? 'Марко Левченко' : 'Marko Levchenko'
  return {
    status: 'ready',
    data: {
      name: uk ? 'Основи статистики' : 'Basic statistics',
      code: 'STAT-101',
      teacher: olena,
      room: uk ? 'Корпус 2, аудиторія 214' : 'Building 2, room 214',
      starts: '2027-02-02T08:00:00Z',
      students: 28,
      published: false,
      history: [
        { id: 'h2', text: uk ? 'Аудиторію змінено з 210 на 214' : 'Changed the room from 210 to 214', author: marko, date: '2026-12-18T12:40:00Z' },
        { id: 'h1', text: uk ? 'Курс створено' : 'Created the course', author: olena, date: '2026-12-10T09:15:00Z' },
      ],
      notes: [
        { id: 'n1', text: uk ? 'Перевірити проєктор до першої лекції.' : 'Check the projector before the first lecture.', author: marko, date: '2026-12-18T12:45:00Z' },
      ],
    },
  }
}

const emptyCourse: CourseDetail = { name: '', code: '', teacher: '', room: '', starts: '2027-01-01T00:00:00Z', students: 0, published: false, history: [], notes: [] }

export function startDetail(course: CourseDetail = emptyCourse): DetailState {
  return { course, tab: 'overview', draft: '', error: '', message: '' }
}

export function openDetailTab(state: DetailState, tab: string): DetailState {
  return { ...state, tab: tab as DetailTab, message: '' }
}

export function writeNote(state: DetailState, draft: string): DetailState {
  return { ...state, draft, error: '' }
}

export function togglePublished(state: DetailState, locale: ScreenLocale, now = new Date()): DetailState {
  const texts = detailTexts[locale]
  const published = !state.course.published
  const event = { id: `h${state.course.history.length + 1}`, text: published ? texts.didPublish : texts.didHide, author: texts.you, date: now.toISOString() }
  return {
    ...state,
    course: { ...state.course, published, history: [event, ...state.course.history] },
    message: published ? texts.nowPublished : texts.nowHidden,
  }
}

export function addNote(state: DetailState, locale: ScreenLocale, now = new Date()): DetailState {
  const texts = detailTexts[locale]
  const text = state.draft.trim()
  if (!text) return { ...state, error: texts.noteError, message: '' }
  const note = { id: `n${state.course.notes.length + 1}`, text, author: texts.you, date: now.toISOString() }
  return { ...state, course: { ...state.course, notes: [note, ...state.course.notes] }, draft: '', error: '', message: texts.noteAdded }
}
