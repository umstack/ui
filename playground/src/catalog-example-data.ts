import type {
  AutocompleteItem,
  CalendarHeatmapItem,
  CommandItem,
  DonutChartItem,
  FunnelStage,
  GaugeZone,
  ScatterSeries,
  SemanticColor,
  TourStep,
  TreeItem,
  TreemapItem,
} from '@umstack/core'

/** Components that every framework mounts from its `*-catalog-examples` module. */
export type CatalogKind =
  | 'stack' | 'grid' | 'container' | 'aspect-ratio' | 'timeline' | 'key-value' | 'banner'
  | 'floating-action' | 'sidebar-nav' | 'calendar' | 'color-picker' | 'signature-pad' | 'phone-field' | 'money-field' | 'masked-input' | 'date-input' | 'multi-autocomplete'
  | 'checkbox-group' | 'pagination' | 'command-palette' | 'tree-select' | 'tree-view' | 'transfer-list' | 'hooks' | 'carousel' | 'line-chart' | 'bar-chart' | 'donut-chart' | 'kanban'
  | 'product-tour' | 'feature-hint'
  | 'sparkline' | 'heatmap' | 'calendar-heatmap' | 'chat-message' | 'diff-viewer' | 'file-viewer'
  | 'histogram' | 'scatter-chart' | 'gauge' | 'funnel-chart' | 'treemap' | 'live-chart'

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

export const examScoresData = {
  label: 'Exam score distribution',
  description: 'Final exam scores across 36 students (0–100 points).',
  values: [48, 52, 55, 58, 61, 63, 64, 66, 68, 69, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 94, 95, 97, 98],
  bins: 6,
  min: 40,
  max: 100,
  zoomable: true,
  exportable: true,
}

export const studyScatterData: {
  label: string
  description: string
  xLabel: string
  yLabel: string
  zoomable: boolean
  exportable: boolean
  series: ScatterSeries[]
} = {
  label: 'Study hours vs exam score',
  description: 'Bubble size shows lab attendance count; each programme uses its own marker shape.',
  xLabel: 'Weekly hours',
  yLabel: 'Exam score',
  zoomable: true,
  exportable: true,
  series: [
    {
      name: 'Computer science',
      points: [
        { x: 4, y: 64, size: 8, label: 'CS-21' },
        { x: 7, y: 76, size: 14, label: 'CS-22' },
        { x: 10, y: 86, size: 18, label: 'CS-23' },
        { x: 13, y: 94, size: 22, label: 'CS-24' },
      ],
    },
    {
      name: 'Applied mathematics',
      points: [
        { x: 5, y: 71, size: 10, label: 'AM-21' },
        { x: 8, y: 82, size: 16, label: 'AM-22' },
        { x: 11, y: 89, size: 19, label: 'AM-23' },
        { x: 14, y: 96, size: 24, label: 'AM-24' },
      ],
    },
  ],
}

export const serverLoadGaugeData: {
  label: string
  description: string
  value: number
  min: number
  max: number
  unit: string
  target: number
  targetLabel: string
  exportable: boolean
  zones: GaugeZone[]
} = {
  label: 'Cluster load',
  description: 'Threshold zones combine texture patterns with text labels.',
  value: 74,
  min: 0,
  max: 100,
  unit: '%',
  target: 80,
  targetLabel: 'Autoscale trigger',
  exportable: true,
  zones: [
    { from: 0, to: 60, label: 'Normal', color: 2 },
    { from: 60, to: 85, label: 'Elevated', color: 4 },
    { from: 85, to: 100, label: 'Critical', color: 5 },
  ],
}

export const admissionsFunnelData: {
  label: string
  description: string
  exportable: boolean
  stages: FunnelStage[]
} = {
  label: 'Admissions funnel',
  description: 'Autumn intake conversion across four process steps.',
  exportable: true,
  stages: [
    { label: 'Course page visits', value: 4200 },
    { label: 'Started application', value: 1680 },
    { label: 'Documents verified', value: 924 },
    { label: 'Enrolled students', value: 630 },
  ],
}

export const budgetTreemapData: {
  label: string
  description: string
  zoomable: boolean
  exportable: boolean
  items: TreemapItem[]
} = {
  label: 'Faculty budget allocation',
  description: 'Thousands of hryvnias grouped by department with distinct textures.',
  zoomable: true,
  exportable: true,
  items: [
    {
      label: 'Engineering',
      children: [
        { label: 'Compute cluster', value: 420 },
        { label: 'Robotics lab', value: 210 },
        { label: 'Workstations', value: 150 },
      ],
    },
    {
      label: 'Research',
      children: [
        { label: 'Digital library', value: 260 },
        { label: 'Field grants', value: 185 },
        { label: 'Conferences', value: 95 },
      ],
    },
    {
      label: 'Student services',
      children: [
        { label: 'Scholarships', value: 310 },
        { label: 'Mentoring', value: 110 },
      ],
    },
  ],
}

export const apiLatencyLiveData = {
  label: 'API latency stream',
  description: 'Stabilized Y-axis and fixed gutter prevent jumping between incoming samples.',
  categories: ['10:00:00', '10:00:05', '10:00:10', '10:00:15', '10:00:20', '10:00:25', '10:00:30', '10:00:35'],
  series: [
    { name: 'p50 (ms)', values: [38, 41, 39, 43, 40, 42, 41, 44] },
    { name: 'p95 (ms)', values: [88, 92, 85, 96, 91, 94, 89, 95] },
  ],
  windowSize: 12,
  zoomable: true,
  exportable: true,
}
