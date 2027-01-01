import type {
  AreaChartOptions,
  AutocompleteItem,
  BarChartOptions,
  CalendarHeatmapItem,
  CandlestickChartOptions,
  ComboChartOptions,
  CommandItem,
  DonutChartItem,
  FunnelStage,
  GaugeZone,
  InteractiveChartOptions,
  FilterFieldDefinition,
  FilterGroup,
  LineChartOptions,
  RadarChartOptions,
  SankeyChartOptions,
  SunburstChartOptions,
  ScatterSeries,
  OverflowListItem,
  SelectOption,
  MentionItem,
  SemanticColor,
  SmallMultiplesOptions,
  TourStep,
  TreeItem,
  TreemapItem,
} from '@umstack/core'

/** Components that every framework mounts from its `*-catalog-examples` module. */
export type CatalogKind =
  | 'button' | 'input' | 'select' | 'switch' | 'tabs' | 'accordion' | 'alert' | 'badge' | 'slider' | 'progress'
  | 'stack' | 'grid' | 'container' | 'aspect-ratio' | 'timeline' | 'key-value' | 'banner'
  | 'floating-action' | 'sidebar-nav' | 'calendar' | 'color-picker' | 'signature-pad' | 'phone-field' | 'money-field' | 'masked-input' | 'date-input' | 'multi-autocomplete'
  | 'checkbox-group' | 'pagination' | 'command-palette' | 'tree-select' | 'tree-view' | 'transfer-list' | 'hooks' | 'carousel' | 'line-chart' | 'bar-chart' | 'area-chart' | 'combo-chart' | 'small-multiples' | 'donut-chart' | 'kanban'
  | 'product-tour' | 'feature-hint'
  | 'sparkline' | 'heatmap' | 'calendar-heatmap' | 'chat-message' | 'diff-viewer' | 'file-viewer' | 'natural-date-input'
  | 'app-frame' | 'bottom-nav' | 'tab-bar' | 'table-of-contents' | 'page-header' | 'account-switcher' | 'navigation-progress' | 'mega-menu' | 'help-panel' | 'breadcrumb'
  | 'histogram' | 'scatter-chart' | 'gauge' | 'funnel-chart' | 'treemap' | 'radar-chart' | 'sankey-chart' | 'candlestick-chart' | 'sunburst-chart' | 'live-chart' | 'interactive-chart'
  | 'tag-input' | 'repeatable-rows' | 'cascading-select' | 'password-field' | 'choice-cards'
  | 'survey-grid' | 'rating' | 'unit-field' | 'ukrainian-name-field' | 'address-field'
  | 'consent-field' | 'slug-field'
  | 'icons'
  | 'overflow-list' | 'container-visibility' | 'sticky-section' | 'masonry' | 'split-tabs' | 'snap-row' | 'auto-hide-header' | 'text' | 'heading' | 'visually-hidden'
  | 'relative-time' | 'countdown' | 'count-up' | 'meter' | 'status-dot' | 'reaction-bar' | 'result-page' | 'error-page' | 'settings-list' | 'watermark'
  | 'qr-code' | 'image-gallery' | 'image-compare' | 'audio-player' | 'video-player'
  | 'image-cropper' | 'camera-capture' | 'voice-recorder' | 'barcode-scanner' | 'image-annotator'
  | 'org-chart' | 'flow-diagram' | 'comparison-table' | 'pivot-table' | 'virtual-table' | 'context-menu' | 'menubar' | 'hover-card' | 'range-slider' | 'editable-text' | 'splitter' | 'rich-select' | 'comment-thread' | 'activity-feed' | 'seat-map'
  | 'json-viewer' | 'log-viewer' | 'code-block' | 'markdown-viewer' | 'formula-viewer' | 'expandable-text'
  | 'event-calendar' | 'timetable' | 'agenda-list' | 'gantt-chart' | 'resource-planner'
  | 'month-picker' | 'week-picker' | 'duration-field' | 'working-hours' | 'repeat-rule'
  | 'confirm-popover' | 'selection-bar' | 'unsaved-changes-bar' | 'connection-bar'
  | 'shortcut-sheet' | 'session-warning' | 'cookie-consent' | 'notification-center'
  | 'swipe-actions' | 'pull-to-refresh'
  | 'text-editor' | 'markdown-editor' | 'code-field' | 'form-wizard'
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
  {
    value: 'theme-page',
    label: 'Switch theme…',
    section: 'Preferences',
    pageTitle: 'Theme',
    children: [
      { value: 'theme-light', label: 'Light theme' },
      { value: 'theme-dark', label: 'Dark theme' },
      { value: 'theme-system', label: 'Match system' },
    ],
  },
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
      unavailable: 'Номери цієї країни не приймаються. Виберіть іншу країну.',
      tooShort: 'Номер закороткий. Додайте цифри, яких бракує.',
      tooLong: 'Номер задовгий. Приберіть зайві цифри.',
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

export const supplierRadarData: RadarChartOptions = {
  label: 'Supplier scores',
  description: 'Points from 0 to 100 in six criteria. The delivery score of Orion is missing.',
  categories: ['Price', 'Quality', 'Delivery', 'Support', 'Warranty', 'Documentation'],
  series: [
    { name: 'Nova', values: [82, 64, 91, 70, 58, 76] },
    { name: 'Orion', values: [61, 88, null, 79, 84, 66] },
  ],
  max: 100,
  exportable: true,
}

export const applicantFlowData: SankeyChartOptions = {
  label: 'From first contact to enrolment',
  description: 'Applicants of the autumn intake. Twelve of them returned to an earlier step.',
  links: [
    { source: 'Website', target: 'Applied', value: 420 },
    { source: 'School visits', target: 'Applied', value: 260 },
    { source: 'Friends', target: 'Applied', value: 120 },
    { source: 'Applied', target: 'Interview', value: 520 },
    { source: 'Applied', target: 'Rejected', value: 280 },
    { source: 'Interview', target: 'Enrolled', value: 390 },
    { source: 'Interview', target: 'Rejected', value: 130 },
    { source: 'Interview', target: 'Applied', value: 12 },
  ],
  zoomable: true,
  exportable: true,
}

export const sharePriceData: CandlestickChartOptions = {
  label: 'Share price',
  description: 'Hryvnias for each trading day. The exchange was closed on 9 March.',
  items: [
    { label: '2 Mar', open: 142, high: 149, low: 140, close: 147 },
    { label: '3 Mar', open: 147, high: 151, low: 145, close: 150 },
    { label: '4 Mar', open: 150, high: 152, low: 143, close: 144 },
    { label: '5 Mar', open: 144, high: 148, low: 141, close: 144 },
    { label: '6 Mar', open: 145, high: 156, low: 144, close: 155 },
    { label: '9 Mar', open: null, high: null, low: null, close: null },
    { label: '10 Mar', open: 156, high: 161, low: 153, close: 159 },
    { label: '11 Mar', open: 159, high: 160, low: 151, close: 152 },
    { label: '12 Mar', open: 152, high: 155, low: 146, close: 148 },
    { label: '13 Mar', open: 148, high: 158, low: 147, close: 157 },
  ],
  zoomable: true,
  exportable: true,
}

export const universitySpendingData: SunburstChartOptions = {
  label: 'University spending',
  description: 'Millions of hryvnias by area, unit, and purpose',
  items: [
    {
      label: 'Teaching',
      children: [
        { label: 'Salaries', children: [{ label: 'Professors', value: 42 }, { label: 'Assistants', value: 18 }] },
        { label: 'Materials', value: 12 },
      ],
    },
    { label: 'Campus', children: [{ label: 'Heating', value: 14 }, { label: 'Repairs', value: 9 }] },
    {
      label: 'Research',
      children: [
        { label: 'Laboratories', children: [{ label: 'Physics', value: 12 }, { label: 'Biology', value: 8 }] },
        { label: 'Travel', value: 5 },
      ],
    },
  ],
  exportable: true,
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

export const yearlyApplications: InteractiveChartOptions = {
  type: 'bar',
  label: 'Applications by month',
  description: 'Two intakes over a year and a half',
  categories: [
    'Jan 2025', 'Feb 2025', 'Mar 2025', 'Apr 2025', 'May 2025', 'Jun 2025', 'Jul 2025', 'Aug 2025', 'Sep 2025',
    'Oct 2025', 'Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026',
  ],
  series: [
    { name: 'Bachelor', values: [120, 135, 160, 210, 280, 420, 610, 540, 320, 180, 150, 110, 130, 148, 172, 230, 310, 455] },
    { name: 'Master', values: [80, 92, 88, 120, 150, 190, 260, 310, 210, 120, 95, 70, 86, 97, 101, 133, 162, 204] },
  ],
  zoomable: true,
  exportable: true,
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

export const overflowTopics: readonly OverflowListItem[] = [
  { key: 'algorithms', label: 'Algorithms' },
  { key: 'a11y', label: 'Accessibility' },
  { key: 'tokens', label: 'Design tokens' },
  { key: 'testing', label: 'Testing', badge: '4' },
  { key: 'security', label: 'Security', disabled: true },
  { key: 'systems', label: 'Systems' },
]

export const masonryNotes = [
  { title: 'Week 1: Foundations', body: 'Core layout tokens, spacing rhythm, and semantic landmarks.' },
  { title: 'Week 2: Container queries', body: 'Querying parent inline size instead of the browser window allows cards and sidebars to adapt inside any grid column without fragile viewport breakpoints.' },
  { title: 'Week 3: Keyboard flow', body: 'Preserving DOM order guarantees Tab order matches visual reading order.' },
  { title: 'Week 4: Sticky offsets', body: 'Scroll padding and focusin guards keep focused buttons uncovered by sticky headers and footers across long documents.' },
  { title: 'Week 5: Scroll snap', body: 'Smooth touch swipes paired with ArrowLeft, ArrowRight, Home, and End.' },
  { title: 'Week 6: Reduced motion', body: 'Auto-hiding chrome stays stationary whenever reduced motion is active.' },
]

export const snapCourseCards = [
  { title: 'Linear Algebra', subtitle: 'Vector spaces and eigenvalues', meta: '12 modules' },
  { title: 'Algorithms', subtitle: 'Graphs, trees, and dynamic programming', meta: '14 modules' },
  { title: 'Accessibility', subtitle: 'WCAG 2.2, ARIA, and keyboard focus', meta: '8 modules' },
  { title: 'Design Systems', subtitle: 'Semantic tokens and multi-adapter parity', meta: '10 modules' },
  { title: 'Distributed Systems', subtitle: 'Consensus, clocks, and fault tolerance', meta: '16 modules' },
]

export const campusOptions: SelectOption[] = [
  { value: 'kyiv', label: 'Kyiv Central Campus' },
  { value: 'lviv', label: 'Lviv Innovation Hub' },
  { value: 'odesa', label: 'Odesa Maritime Campus' },
  { value: 'remote', label: 'Remote / Online' },
]

export const courseTabItems = [
  { id: 'overview', label: 'Overview', body: 'Covers core data structures, asymptotic analysis, and practical coding labs.' },
  { id: 'syllabus', label: 'Syllabus', body: '12 weekly modules including trees, graphs, dynamic programming, and testing.' },
  { id: 'schedule', label: 'Schedule', body: 'Lectures on Tuesdays and Thursdays at 10:20; office hours on Friday.' },
] as const

export const courseFaqItems = [
  { key: 'dates', title: 'Course dates', subtitle: 'Autumn semester', body: 'Classes begin on September 8 and conclude with project demos on December 18.' },
  { key: 'assessment', title: 'Assessment criteria', subtitle: '100-point scale', body: 'Weekly labs account for 60%, midterm review 15%, and the final project 25%.' },
  { key: 'prerequisites', title: 'Prerequisites', subtitle: 'Recommended background', body: 'Familiarity with one programming language and basic discrete mathematics.' },
] as const

export const alertTones: readonly { color: SemanticColor; label: string; title: string; body: string }[] = [
  { color: 'primary', label: 'Info', title: 'Schedule published', body: 'Autumn semester lab sessions are now available in your calendar.' },
  { color: 'success', label: 'Success', title: 'Draft saved', body: 'All course syllabus updates have been stored.' },
  { color: 'warning', label: 'Warning', title: 'Enrollment closing soon', body: 'Only 4 seats remain for the Friday workshop group.' },
  { color: 'danger', label: 'Danger', title: 'Sync interrupted', body: 'Check your network connection and retry saving the gradebook.' },
]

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
