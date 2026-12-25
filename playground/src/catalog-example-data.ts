import type { AutocompleteItem, CommandItem, SemanticColor, TreeItem } from '@umstack/core'

/** Components that every framework mounts from its `*-catalog-examples` module. */
export type CatalogKind =
  | 'stack' | 'grid' | 'container' | 'aspect-ratio' | 'timeline' | 'key-value' | 'banner'
  | 'floating-action' | 'sidebar-nav' | 'calendar' | 'color-picker' | 'phone-field' | 'date-input' | 'multi-autocomplete'
  | 'checkbox-group' | 'pagination' | 'command-palette' | 'tree-view' | 'hooks' | 'carousel'

/** One set of sample content, so the framework demos stay comparable. */
export const courses: [string, ...string[]] = ['Algebra', 'Biology', 'Chemistry', 'History']
type Milestone = { title: string; time: string; description: string; color: SemanticColor }
export const milestones: [Milestone, Milestone, Milestone] = [
  { title: 'Draft created', time: '1 September', description: 'The syllabus was added.', color: 'default' },
  { title: 'Approved', time: '5 September', description: 'The department approved the plan.', color: 'success' },
  { title: 'Enrollment opens', time: '12 September', description: 'Students can join.', color: 'primary' },
]
export const courseDetails = [
  { label: 'Teacher', value: 'Olena Koval' },
  { label: 'Credits', value: '4' },
  { label: 'Language', value: 'Ukrainian' },
]
export const cities: AutocompleteItem[] = [
  { value: 'kyiv', label: 'Kyiv' },
  { value: 'lviv', label: 'Lviv' },
  { value: 'odesa', label: 'Odesa' },
  { value: 'kharkiv', label: 'Kharkiv' },
]
export const commands: CommandItem[] = [
  { value: 'new-course', label: 'New course', section: 'Create', shortcut: 'mod+shift+n', icon: 'M12 5v14M5 12h14', keywords: ['add', 'class'] },
  { value: 'invite', label: 'Invite students', section: 'Create', description: 'Send a course code by email', icon: 'M4 6h16v12H4ZM4 7l8 6 8-6' },
  { value: 'gradebook', label: 'Open gradebook', section: 'Go to', shortcut: 'g', icon: 'M5 4h14v16H5ZM9 4v16', keywords: ['marks', 'scores'] },
  { value: 'schedule', label: 'Open schedule', section: 'Go to', icon: 'M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4', keywords: ['calendar', 'timetable'] },
  { value: 'archive', label: 'Archive course', section: 'Manage', description: 'Only course owners can archive', disabled: true },
]
export const courseTree: TreeItem[] = [
  { value: 'lessons', label: 'Lessons', children: [
    { value: 'week-1', label: 'Week 1', children: [{ value: 'intro', label: 'Introduction' }, { value: 'reading', label: 'Reading list' }] },
    { value: 'week-2', label: 'Week 2', description: 'Opens on 8 September' },
  ] },
  { value: 'grades', label: 'Grades', disabled: true },
  { value: 'archive', label: 'Archive', hasChildren: true },
]
/** Fails on the first try, so every demo shows the retry row. */
export function createArchiveLoader() {
  let attempts = 0
  return async (): Promise<TreeItem[]> => {
    await new Promise(resolve => { setTimeout(resolve, 600) })
    if (++attempts === 1) throw new Error('The archive is offline')
    return [{ value: 'archive-2025', label: 'Course 2025' }, { value: 'archive-2024', label: 'Course 2024' }]
  }
}
export const calendarRange = { locale: 'en-US', defaultValue: '2026-09-15', min: '2026-09-07', max: '2026-10-30' }
export const defaultAccent = '#006fee'
export const accentSwatches = [
  { value: '#006fee', label: 'Blue' },
  { value: '#7828c8', label: 'Purple' },
  { value: '#17c964', label: 'Green' },
  { value: '#f31260', label: 'Red' },
]
export const inviteCode = 'COURSE-2026'
/** Ukrainian and English texts for the phone field, whose country names follow the same language. */
export const phoneExamples = {
  en: {
    locale: 'en',
    label: 'Contact phone',
    description: 'Type a number or paste one from any country.',
    submit: 'Submit phone',
    reset: 'Reset phone',
    labels: {},
  },
  uk: {
    locale: 'uk',
    label: 'Контактний телефон',
    description: 'Введіть номер або вставте номер будь-якої країни.',
    submit: 'Надіслати телефон',
    reset: 'Скинути телефон',
    labels: {
      field: 'Номер телефону',
      country: 'Країна',
      noCountry: 'не вибрано',
      search: 'Пошук країни',
      empty: 'Країн не знайдено.',
      results: (count: number) => `Знайдено країн: ${count}.`,
      required: 'Введіть номер телефону.',
      countryRequired: 'Виберіть країну.',
      unknownCountry: 'Почніть із коду країни, наприклад +380.',
      unavailable: 'Номери цієї країни не приймаються.',
      tooShort: 'Номер закороткий.',
      tooLong: 'Номер задовгий.',
    },
  },
}
