import type {
  AreaChartOptions,
  AutocompleteItem,
  BarChartOptions,
  CalendarHeatmapItem,
  ComboChartOptions,
  CommandItem,
  DonutChartItem,
  FilterFieldDefinition,
  FilterGroup,
  LineChartOptions,
  MentionItem,
  SemanticColor,
  SmallMultiplesOptions,
  TourStep,
  TreeItem,
} from '@umstack/core'

/** Components that every framework mounts from its `*-catalog-examples` module. */
export type CatalogKind =
  | 'stack' | 'grid' | 'container' | 'aspect-ratio' | 'timeline' | 'key-value' | 'banner'
  | 'floating-action' | 'sidebar-nav' | 'calendar' | 'color-picker' | 'signature-pad' | 'phone-field' | 'money-field' | 'masked-input' | 'date-input' | 'multi-autocomplete'
  | 'checkbox-group' | 'pagination' | 'command-palette' | 'tree-select' | 'tree-view' | 'transfer-list' | 'hooks' | 'carousel' | 'line-chart' | 'bar-chart' | 'area-chart' | 'combo-chart' | 'small-multiples' | 'donut-chart' | 'kanban'
  | 'product-tour' | 'feature-hint'
  | 'sparkline' | 'heatmap' | 'calendar-heatmap' | 'chat-message' | 'diff-viewer' | 'file-viewer' | 'natural-date-input'
  | 'mention-field' | 'filter-builder' | 'country-picker' | 'language-picker' | 'time-zone-picker' | 'currency-picker' | 'emoji-picker'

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
export const facultyTree: TreeItem[] = [
  { value: 'science', label: 'Faculty of Science', children: [
    { value: 'mathematics', label: 'Mathematics', children: [
      { value: 'algebra', label: 'Algebra', children: [{ value: 'ma-11', label: 'Group MA-11' }, { value: 'ma-12', label: 'Group MA-12' }] },
      { value: 'geometry', label: 'Geometry', children: [{ value: 'mg-11', label: 'Group MG-11' }] },
    ] },
    { value: 'physics', label: 'Physics', children: [
      { value: 'ph-11', label: 'Group PH-11' },
      { value: 'ph-12', label: 'Group PH-12', description: 'Enrollment is closed', disabled: true },
    ] },
  ] },
  { value: 'arts', label: 'Faculty of Arts', children: [{ value: 'music', label: 'Music' }, { value: 'theatre', label: 'Theatre' }] },
  { value: 'law', label: 'Faculty of Law', hasChildren: true },
]
export const defaultAudience = ['algebra']
/** Fails on the first try, so every demo shows the retry row. */
export function createGroupLoader() {
  let attempts = 0
  return async (): Promise<TreeItem[]> => {
    await new Promise(resolve => { setTimeout(resolve, 600) })
    if (++attempts === 1) throw new Error('The faculty list is offline')
    return [{ value: 'law-11', label: 'Group LAW-11' }, { value: 'law-21', label: 'Group LAW-21' }]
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
export const enrollment = {
  label: 'Course enrollment',
  description: 'Students per month; December was not recorded for evening courses.',
  categories: ['September', 'October', 'November', 'December', 'January', 'February'],
  series: [
    { name: 'Day courses', values: [320, 342, 338, 351, 298, 365] },
    { name: 'Evening courses', values: [120, 148, 163, null, 140, 171] },
    { name: 'Online courses', values: [210, 236, 262, 281, 305, 330] },
  ],
}
export const revenue: typeof enrollment = {
  label: 'Balance by quarter',
  description: 'Thousands of hryvnias.',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: 'Tuition', values: [420, 380, 120, 510] },
    { name: 'Grants', values: [90, 140, 60, 75] },
    { name: 'Operating result', values: [60, -35, -110, 95] },
  ],
}
export const workload: { label: string; description: string; items: DonutChartItem[] } = {
  label: 'Teaching load',
  description: 'Hours in the autumn semester.',
  items: [{ label: 'Lectures', value: 64 }, { label: 'Seminars', value: 48 }, { label: 'Labs', value: 32 }, { label: 'Consultations', value: 16 }],
}
/** Each framework demo marks its own page elements, because several demos can be on one page. */
export const tourSteps = (framework: string): TourStep[] => [
  { target: `#tour-${framework}-search`, title: 'Find a course', content: 'Search by course name or teacher.' },
  { target: `#tour-${framework}-filter`, title: 'Narrow the list', content: 'Filters work together with the search.', placement: 'right' },
  { target: `#tour-${framework}-create`, title: 'Create your own', content: 'A draft stays private until you publish it.' },
]
export const exportHint = { title: 'New: export to Excel', content: 'Download the grades of the whole group in one file.', version: 'export-1' }
export const applications = {
  label: 'Applications in the last 12 weeks',
  values: [14, 18, 17, null, 25, 24, 31, 29, 36, 0, 41, 47],
  categories: Array.from({ length: 12 }, (_, index) => `Week ${index + 1}`),
}
export const roomLoad = {
  label: 'Timetable load',
  description: 'Rooms in use. Wednesday evening was not recorded, and no classes run late on Friday.',
  rows: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  columns: ['08:30', '10:20', '12:10', '14:00', '15:50', '17:40'],
  values: [
    [21, 38, 40, 27, 12, 4],
    [18, 35, 39, 30, 16, 6],
    [24, 40, 37, 22, null, null],
    [19, 33, 36, 28, 14, 3],
    [15, 29, 26, 9, 2, 0],
  ],
}
/** Repeatable sample: quiet weekends, a summer break, and a week in March without records. */
export const libraryVisits: { label: string; description: string; year: number; items: CalendarHeatmapItem[] } = {
  label: 'Library visits in 2026',
  description: 'Visits per day. The counter was broken from 9 to 15 March.',
  year: 2026,
  items: Array.from({ length: 365 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 0, index + 1))
    const day = date.toISOString().slice(0, 10)
    if (day >= '2026-03-09' && day <= '2026-03-15') return { date: day, value: null }
    const closed = date.getUTCDay() === 0 || (day >= '2026-07-01' && day <= '2026-08-24')
    return { date: day, value: closed ? 0 : 20 + ((index * 37) % 61) + (date.getUTCDay() === 6 ? 0 : 60) }
  }),
}

export const enrollmentChange: LineChartOptions = {
  label: 'Applications compared with last year',
  description: 'Each month next to the same month of the previous year',
  categories: ['September', 'October', 'November', 'December'],
  series: [{ name: 'Applications', values: [320, 342, 338, 390] }],
  comparison: { label: 'Last year', series: [{ name: 'Applications', values: [290, 315, 352, 340] }] },
  targets: [{ label: 'Target', value: 400 }],
  ranges: [{ label: 'Usual range', from: 300, to: 360 }],
}

export const revenueStacked: BarChartOptions = {
  label: 'Net revenue by channel',
  description: 'Thousands of hryvnias; refunds go below zero, and online sales of Q3 are missing',
  layout: 'stacked',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: 'Online', values: [120, 150, null, 170] },
    { name: 'Campus', values: [80, -25, 110, 95] },
    { name: 'Corporate', values: [60, 75, 90, -20] },
  ],
  targets: [{ label: 'Quarterly target', value: 220 }],
}

export const revenueShare: BarChartOptions = {
  label: 'Share of each channel',
  description: 'Every quarter adds up to 100%',
  layout: 'percent',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: 'Online', values: [120, 150, 90, 180] },
    { name: 'Campus', values: [80, 60, 60, 90] },
    { name: 'Corporate', values: [50, 50, 75, 30] },
  ],
}

export const trafficArea: AreaChartOptions = {
  label: 'Active learners by channel',
  description: 'Weekly active learners, stacked across acquisition channels',
  stacked: true,
  categories: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
  series: [
    { name: 'Organic', values: [320, 360, 390, 410, 460] },
    { name: 'Partner schools', values: [140, 155, 165, 180, 195] },
    { name: 'Campaigns', values: [80, 95, 110, 90, 125] },
  ],
}

export const ordersCombo: ComboChartOptions = {
  label: 'Applications and conversion',
  description: 'Applications (left axis) compared with conversion rate (right axis)',
  categories: ['Sep', 'Oct', 'Nov', 'Dec', 'Jan'],
  primaryAxisLabel: 'Applications',
  secondaryAxisLabel: 'Conversion (%)',
  formatSecondaryValue: (value: number) => `${value}%`,
  series: [
    { name: 'Applications', type: 'bar', values: [420, 510, 480, 390, 560] },
    { name: 'Conversion', type: 'line', axis: 'secondary', values: [14.2, 16.8, 15.9, 13.5, 18.4] },
  ],
  targets: [{ label: 'Target conversion', value: 16, axis: 'secondary' }],
}

export const regionalMultiples: SmallMultiplesOptions = {
  label: 'Quarterly tuition by campus',
  description: 'Thousands of hryvnias, plotted on one shared scale',
  type: 'bar',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  targets: [{ label: 'Campus goal', value: 300 }],
  panels: [
    {
      key: 'kyiv',
      label: 'Kyiv',
      series: [
        { name: 'Day courses', values: [320, 350, 380, 410] },
        { name: 'Online', values: [180, 210, 240, 260] },
      ],
    },
    {
      key: 'lviv',
      label: 'Lviv',
      series: [
        { name: 'Day courses', values: [140, 165, 175, 190] },
        { name: 'Online', values: [90, 110, 125, 140] },
      ],
    },
    {
      key: 'odesa',
      label: 'Odesa',
      series: [
        { name: 'Day courses', values: [75, 90, 85, 110] },
        { name: 'Online', values: [45, 55, 65, 70] },
      ],
    },
  ],
}

export const mentionPeople: MentionItem[] = [
  { value: 'olena', label: 'Olena Koval', handle: 'olena.koval', description: 'Dean · Mathematics', keywords: ['олена', 'коваль'] },
  { value: 'taras', label: 'Taras Melnyk', handle: 'taras', description: 'Course reviewer', keywords: ['тарас', 'мельник'] },
  { value: 'iryna', label: 'Iryna Savchenko', handle: 'iryna.s', description: 'Lab coordinator', keywords: ['ірина', 'савченко'] },
  { value: 'bohdan', label: 'Bohdan Bondar', handle: 'bohdan', description: 'Student advisor', keywords: ['богдан', 'бондар'] },
]

export const filterFields: FilterFieldDefinition[] = [
  { name: 'title', label: 'Course title', type: 'text', placeholder: 'e.g. Algebra' },
  { name: 'credits', label: 'Credits', type: 'number', placeholder: '4' },
  { name: 'startsOn', label: 'Start date', type: 'date' },
  { name: 'active', label: 'Active', type: 'boolean' },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'draft', label: 'Draft' },
      { value: 'archived', label: 'Archived' },
    ],
  },
]

export const defaultFilterGroup: FilterGroup = {
  id: 'grp-root',
  kind: 'group',
  combinator: 'and',
  items: [
    { id: 'rule-1', kind: 'rule', field: 'status', operator: 'equals', value: 'open' },
    { id: 'rule-2', kind: 'rule', field: 'credits', operator: 'gte', value: '3' },
  ],
}

export const sampleCoursesForFilter = [
  { title: 'Linear Algebra', credits: 4, startsOn: '2026-09-01', active: true, status: 'open' },
  { title: 'Organic Chemistry', credits: 5, startsOn: '2026-09-15', active: true, status: 'open' },
  { title: 'Discrete Math', credits: 2, startsOn: '2026-10-01', active: false, status: 'draft' },
  { title: 'Ukrainian History', credits: 3, startsOn: '2026-02-01', active: false, status: 'archived' },
]

export const pickerLocales = {
  en: {
    locale: 'en',
    submit: 'Submit',
    reset: 'Reset',
    empty: 'Nothing submitted yet',
    saved: 'Submitted',
    mentionLabel: 'Review comment',
    mentionHint: 'Type @ to mention a colleague.',
    filterLabel: 'Course filters',
    filterHint: 'Combine conditions with AND / OR.',
    countryLabel: 'Country of residence',
    languageLabel: 'Interface language',
    timeZoneLabel: 'Class time zone',
    currencyLabel: 'Invoice currency',
    emojiLabel: 'Course icon',
  },
  uk: {
    locale: 'uk',
    submit: 'Надіслати',
    reset: 'Скинути',
    empty: 'Ще нічого не надіслано',
    saved: 'Надіслано',
    mentionLabel: 'Коментар до перевірки',
    mentionHint: 'Введіть @, щоб згадати колегу.',
    filterLabel: 'Фільтри курсів',
    filterHint: 'Поєднуйте умови через «І» та «АБО».',
    countryLabel: 'Країна проживання',
    languageLabel: 'Мова інтерфейсу',
    timeZoneLabel: 'Часовий пояс занять',
    currencyLabel: 'Валюта рахунку',
    emojiLabel: 'Емодзі курсу',
  },
}
