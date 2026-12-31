import type {
  CodeBlockLabels,
  ExpandableTextLabels,
  FormulaViewerLabels,
  JsonViewerLabels,
  LogEntry,
  LogViewerLabels,
  MarkdownViewerLabels,
} from '@umstack/core'

export const sampleJsonPayload = {
  service: 'umstack-registry',
  version: '0.1.0',
  region: 'eu-central',
  campus: {
    city: 'Київ',
    faculties: ['Математика', 'Інформатика', 'Фізика'],
    activeStudents: 4280,
    openEnrollment: true,
  },
  limits: {
    maxUploadMb: 25,
    ratePerMinute: 120,
    maintenanceWindow: null,
  },
}

export const sampleLogEntries: LogEntry[] = [
  { id: 'l-1', level: 'debug', timestamp: '09:14:02', source: 'router', message: 'Matched route /api/v2/courses' },
  { id: 'l-2', level: 'info', timestamp: '09:14:03', source: 'auth', message: 'Сесію підтверджено для користувача olena.koval' },
  { id: 'l-3', level: 'warn', timestamp: '09:14:05', source: 'db', message: 'Query exceeded 250ms budget', details: 'SELECT id, title FROM courses WHERE term = \'2026-fall\' ORDER BY updated_at DESC;' },
  { id: 'l-4', level: 'info', timestamp: '09:14:06', source: 'cache', message: 'Refreshed catalog snapshot (48 items)' },
  { id: 'l-5', level: 'error', timestamp: '09:14:08', source: 'mailer', message: 'SMTP timeout while delivering enrollment receipt', details: 'ETIMEDOUT 198.51.100.12:587 after 5000ms (retry 1 of 3 scheduled)' },
]

export const sampleCodeSnippet = `import { highlightCode, parseMarkdown } from '@umstack/core'

export function renderReleaseNote(source: string) {
  const doc = parseMarkdown(source, { allowImages: false })
  const preview = highlightCode('const ok = true', 'ts')
  return { blocks: doc.blocks.length, lines: preview.length }
}`

export const sampleMarkdownContent = `# Правила курсу · Course Notes

All text is treated as **untrusted**: raw HTML tags such as <script>alert(1)</script> or <img src="x" onerror="alert(1)"> stay literal text, and [unsafe links](javascript:alert(1)) become plain words.

- [x] CommonMark text and tables
- [x] Highlighted fenced code blocks
- [ ] Custom plugins (not needed)

> Заняття розпочинаються о **09:00** в аудиторії \`214\`.

| Adapter | Package | Status |
| :--- | :--- | ---: |
| Web | \`@umstack/web\` | Ready |
| React | \`@umstack/react\` | Ready |

\`\`\`ts
const safe = true
console.log('Safe Markdown', safe)
\`\`\`

Read the [umstack docs](https://umstack.dev) for setup details.`

export const sampleFormulaQuadratic = 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'
export const sampleFormulaSum = '\\sum_{i=1}^{n} i^2 = \\frac{n(n+1)(2n+1)}{6}'
export const sampleFormulaMatrix = 'A = \\begin{pmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{pmatrix}'

export const sampleLongTextEn =
  'The Faculty of Applied Mathematics has published the updated syllabus for the autumn semester. Students enrolled in Linear Algebra, Data Structures, and Web Accessibility can download lecture notes, seminar exercises, and grading rubrics directly from the course portal. Office hours take place every Tuesday and Thursday in Room 214, and remote consultations are available by appointment through the department schedule.'

export const sampleLongTextUk =
  'Факультет прикладної математики оприлюднив оновлену програму на осінній семестр. Студенти курсів лінійної алгебри, структур даних та веб-доступності можуть завантажити конспекти лекцій, завдання для семінарів і критерії оцінювання на порталі курсу. Консультації викладачів відбуваються щовівторка та щочетверга в аудиторії 214, а також онлайн за попереднім записом.'

const ukPlurals = new Intl.PluralRules('uk')
/** `one` is for 1 and 21, `few` for 2 to 4, `many` for the rest. */
const ukCount = (count: number, one: string, few: string, many: string) => {
  const rule = ukPlurals.select(count)
  return `${count} ${rule === 'one' ? one : rule === 'few' ? few : many}`
}

export const ukJsonLabels: Partial<JsonViewerLabels> = {
  tree: 'Дані JSON',
  search: 'Пошук у JSON',
  searchPlaceholder: 'Пошук ключів або значень…',
  clearSearch: 'Очистити пошук',
  expandAll: 'Розгорнути все',
  collapseAll: 'Згорнути все',
  copy: 'Копіювати JSON',
  copied: 'Скопійовано',
  copyFailed: 'Не скопійовано. Спробуйте ще раз',
  invalidJson: 'Некоректний JSON',
  noMatches: 'Збігів не знайдено.',
  empty: 'Даних немає.',
  circular: '[Цикл]',
  items: n => ukCount(n, 'елемент', 'елементи', 'елементів'),
  keys: n => ukCount(n, 'ключ', 'ключі', 'ключів'),
  truncated: n => `Показано лише перші ${ukCount(n, 'запис', 'записи', 'записів')}. Копіювання охоплює всі.`,
  matches: n => `Збігів: ${n}`,
}

export const ukLogLabels: Partial<LogViewerLabels> = {
  region: 'Журнал подій',
  search: 'Пошук у журналі',
  searchPlaceholder: 'Фільтр повідомлень…',
  clearSearch: 'Очистити пошук',
  levelsGroup: 'Фільтр за рівнем',
  debug: 'Налагодження',
  info: 'Інфо',
  warn: 'Попередження',
  error: 'Помилка',
  follow: 'Стежити за кінцем',
  jumpToLatest: 'До останніх',
  copy: 'Копіювати журнал',
  copied: 'Скопійовано',
  copyFailed: 'Не скопійовано. Спробуйте ще раз',
  empty: 'Записів немає.',
  noMatches: 'Немає записів за фільтром.',
  showDetails: 'Детальніше',
  hideDetails: 'Сховати',
  summary: (shown, total) => `${shown} з ${total}`,
  followingEnabled: 'Стеження за останніми записами ввімкнено.',
  followingPaused: 'Стеження за останніми записами призупинено.',
  newEntries: 'Є нові записи журналу.',
}

export const ukCodeBlockLabels: Partial<CodeBlockLabels> = {
  region: 'Блок коду',
  copy: 'Копіювати код',
  copied: 'Скопійовано',
  copyFailed: 'Не скопійовано. Спробуйте ще раз',
  markedLine: 'Позначений рядок',
}

export const ukMarkdownLabels: Partial<MarkdownViewerLabels> = {
  copyCode: 'Копіювати код',
  copied: 'Скопійовано',
  copyFailed: 'Не скопійовано. Спробуйте ще раз',
  newTab: 'відкривається у новій вкладці',
  tableRegion: 'Таблиця',
  tooLong: limit => `Документ довший за ${ukCount(limit, 'символ', 'символи', 'символів')}.`,
  taskCompleted: 'Виконано',
  taskIncomplete: 'Не виконано',
}

export const ukFormulaLabels: Partial<FormulaViewerLabels> = {
  copy: 'Копіювати TeX',
  copied: 'Скопійовано',
  copyFailed: 'Не скопійовано. Спробуйте ще раз',
  showSource: 'Показати TeX',
  hideSource: 'Сховати TeX',
  invalidFormula: 'Некоректна формула',
  unsupportedCommand: command => `Команда ${command} не підтримується`,
  empty: 'Порожня формула',
}

export const ukExpandableLabels: Partial<ExpandableTextLabels> = {
  showMore: 'Показати більше',
  showLess: 'Згорнути',
}
