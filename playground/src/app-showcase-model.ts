import type { ComponentEntry } from './registry'

export type MockupKind =
  | 'toolbar'
  | 'form'
  | 'table'
  | 'chart'
  | 'overlay'
  | 'navigation'
  | 'feedback'
  | 'layout'

export interface BilingualText {
  readonly en: string
  readonly uk: string
}

export interface AppScreenshotSlot {
  readonly id: string
  readonly slug: string
  readonly priority: 'high' | 'normal'
  readonly appName: BilingualText
  readonly screenTitle: BilingualText
  readonly caption: BilingualText
  readonly suggestedFile: string
  readonly captureNotes: BilingualText
  readonly mockupKind: MockupKind
  readonly status: 'placeholder' | 'provided'
  readonly imageSrc?: string
  readonly imageAlt?: BilingualText
}

interface CuratedSlotConfig {
  readonly idSuffix: string
  readonly priority?: 'high' | 'normal'
  readonly appName: BilingualText
  readonly screenTitle: BilingualText
  readonly caption: BilingualText
  readonly captureNotes: BilingualText
  readonly mockupKind: MockupKind
  readonly status?: 'placeholder' | 'provided'
  readonly imageSrc?: string
  readonly imageAlt?: BilingualText
}

const INVENTED_PORTAL: BilingualText = { en: 'Academic Portal (sample)', uk: 'Навчальний портал (приклад)' }
const INVENTED_ADMIN: BilingualText = { en: 'Curriculum Console (sample)', uk: 'Консоль програм (приклад)' }
const INVENTED_ANALYTICS: BilingualText = { en: 'Deanery Analytics (sample)', uk: 'Аналітика деканату (приклад)' }

const CURATED_SLOTS: Readonly<Record<string, readonly CuratedSlotConfig[]>> = {
  button: [
    {
      idSuffix: 'toolbar',
      priority: 'high',
      appName: INVENTED_ADMIN,
      screenTitle: { en: 'Course editor action bar', uk: 'Панель дій редактора курсу' },
      caption: {
        en: 'Primary “Publish syllabus” button paired with secondary “Save draft” and “Preview” actions.',
        uk: 'Основна кнопка «Опублікувати силабус» поруч із «Зберегти чернетку» та «Перегляд».',
      },
      captureNotes: {
        en: 'Capture a page header or form footer showing primary + secondary button hierarchy (1280×720).',
        uk: 'Зробіть знімок заголовка сторінки або підвалу форми з ієрархією кнопок (1280×720).',
      },
      mockupKind: 'toolbar',
    },
  ],
  form: [
    {
      idSuffix: 'enrollment',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Course enrollment form', uk: 'Форма запису на курс' },
      caption: {
        en: 'Multi-field form combining Input, Select, Checkbox, and native validation errors.',
        uk: 'Форма з кількох полів: Input, Select, Checkbox і нативні повідомлення про помилки.',
      },
      captureNotes: {
        en: 'Capture a real form with synthetic sample text and one visible validation message.',
        uk: 'Зробіть знімок реальної форми з вигаданими даними та одним повідомленням валідації.',
      },
      mockupKind: 'form',
    },
  ],
  input: [
    {
      idSuffix: 'settings',
      priority: 'high',
      appName: INVENTED_ADMIN,
      screenTitle: { en: 'Course metadata fields', uk: 'Поля метаданих курсу' },
      caption: {
        en: 'Labelled text fields with helper descriptions and inline error guidance.',
        uk: 'Підписані текстові поля з підказками та інлайн-помилками.',
      },
      captureNotes: {
        en: 'Capture a form section with 2–3 text fields using invented course names.',
        uk: 'Зробіть знімок розділу форми з 2–3 полями та вигаданими назвами курсів.',
      },
      mockupKind: 'form',
    },
  ],
  select: [
    {
      idSuffix: 'faculty-filter',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Department & term selectors', uk: 'Вибір кафедри та семестру' },
      caption: {
        en: 'Native Select filters sitting in the catalog toolbar alongside search.',
        uk: 'Нативні фільтри Select на панелі каталогу поруч із пошуком.',
      },
      captureNotes: {
        en: 'Capture a filter bar or form row containing 1–2 Select fields.',
        uk: 'Зробіть знімок панелі фільтрів або рядка форми з 1–2 полями Select.',
      },
      mockupKind: 'form',
    },
  ],
  table: [
    {
      idSuffix: 'gradebook',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Course roster & grades table', uk: 'Таблиця відомості курсу' },
      caption: {
        en: 'Dense tabular overview with sortable headers, status chips, and row actions.',
        uk: 'Таблиця з колонками, чипами статусу та діями в рядку.',
      },
      captureNotes: {
        en: 'Capture a table screen populated only with synthetic names and numbers.',
        uk: 'Зробіть знімок таблиці лише з вигаданими іменами та числами.',
      },
      mockupKind: 'table',
    },
  ],
  modal: [
    {
      idSuffix: 'edit-dialog',
      priority: 'high',
      appName: INVENTED_ADMIN,
      screenTitle: { en: 'Edit module details modal', uk: 'Модальне вікно редагування модуля' },
      caption: {
        en: 'Focused native dialog over a dimmed catalog page with Save and Cancel actions.',
        uk: 'Сфокусований нативний діалог поверх сторінки з кнопками «Зберегти» й «Скасувати».',
      },
      captureNotes: {
        en: 'Capture an open modal dialog with synthetic form data and visible backdrop.',
        uk: 'Зробіть знімок відкритого модального вікна з вигаданими даними та затемненням.',
      },
      mockupKind: 'overlay',
    },
  ],
  drawer: [
    {
      idSuffix: 'filters',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Slide-over filter drawer', uk: 'Бічна панель фільтрів' },
      caption: {
        en: 'Right-aligned Drawer holding semester, format, and credit filters without leaving the list.',
        uk: 'Бічна панель із фільтрами семестру, формату та кредитів без виходу зі списку.',
      },
      captureNotes: {
        en: 'Capture an open side drawer beside a list or table screen.',
        uk: 'Зробіть знімок відкритої бічної панелі поруч зі списком або таблицею.',
      },
      mockupKind: 'overlay',
    },
  ],
  tabs: [
    {
      idSuffix: 'course-detail',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Course detail sections', uk: 'Вкладки сторінки курсу' },
      caption: {
        en: 'Overview, Syllabus, Roster, and Grades tabs below the course header.',
        uk: 'Вкладки «Огляд», «Силабус», «Студенти» та «Оцінки» під заголовком курсу.',
      },
      captureNotes: {
        en: 'Capture a detail page header with active and inactive tabs visible.',
        uk: 'Зробіть знімок заголовка сторінки з активною та сусідніми вкладками.',
      },
      mockupKind: 'navigation',
    },
  ],
  'command-palette': [
    {
      idSuffix: 'quick-jump',
      priority: 'high',
      appName: INVENTED_ADMIN,
      screenTitle: { en: 'Quick jump (Cmd+K)', uk: 'Швидкий перехід (Cmd+K)' },
      caption: {
        en: 'Keyboard search across courses, rooms, and settings actions.',
        uk: 'Клавіатурний пошук серед курсів, аудиторій та дій налаштувань.',
      },
      captureNotes: {
        en: 'Capture the open command palette showing grouped results with sample items.',
        uk: 'Зробіть знімок відкритої палітри команд зі згрупованими результатами.',
      },
      mockupKind: 'overlay',
    },
  ],
  'line-chart': [
    {
      idSuffix: 'attendance',
      priority: 'high',
      appName: INVENTED_ANALYTICS,
      screenTitle: { en: 'Weekly attendance trend', uk: 'Тижнева динаміка відвідуваності' },
      caption: {
        en: 'Multi-week trend line paired with KPI summary cards above.',
        uk: 'Лінійний графік по тижнях поруч із картками показників.',
      },
      captureNotes: {
        en: 'Capture a dashboard panel with a LineChart using synthetic figures.',
        uk: 'Зробіть знімок панелі дашборду з LineChart на вигаданих даних.',
      },
      mockupKind: 'chart',
    },
  ],
  'bar-chart': [
    {
      idSuffix: 'faculty-enrollments',
      priority: 'high',
      appName: INVENTED_ANALYTICS,
      screenTitle: { en: 'Enrollments by department', uk: 'Записи за кафедрами' },
      caption: {
        en: 'Grouped bars comparing spring and fall term enrollments.',
        uk: 'Стовпчиковий графік порівняння осіннього та весняного семестрів.',
      },
      captureNotes: {
        en: 'Capture a dashboard card showing a BarChart with sample department labels.',
        uk: 'Зробіть знімок картки з BarChart і вигаданими назвами кафедр.',
      },
      mockupKind: 'chart',
    },
  ],
  kanban: [
    {
      idSuffix: 'approval-board',
      priority: 'high',
      appName: INVENTED_ADMIN,
      screenTitle: { en: 'Syllabus approval board', uk: 'Дошка погодження силабусів' },
      caption: {
        en: 'Draft, In Review, and Approved columns with keyboard-accessible Move menus.',
        uk: 'Колонки «Чернетка», «На перевірці» й «Погоджено» з меню переміщення.',
      },
      captureNotes: {
        en: 'Capture a Kanban board screen with 3–4 columns and invented card titles.',
        uk: 'Зробіть знімок канбан-дошки з 3–4 колонками та вигаданими картками.',
      },
      mockupKind: 'table',
    },
  ],
  'date-picker': [
    {
      idSuffix: 'exam-schedule',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Exam date scheduling', uk: 'Призначення дати іспиту' },
      caption: {
        en: 'DatePicker popup open over a scheduling form with unavailable dates dimmed.',
        uk: 'Відкритий DatePicker у формі розкладу з недоступними датами.',
      },
      captureNotes: {
        en: 'Capture a form with DatePicker open on a sample month.',
        uk: 'Зробіть знімок форми з відкритим DatePicker на довільному місяці.',
      },
      mockupKind: 'form',
    },
  ],
  toast: [
    {
      idSuffix: 'save-confirmation',
      priority: 'high',
      appName: INVENTED_ADMIN,
      screenTitle: { en: 'Action confirmation toast', uk: 'Тост підтвердження дії' },
      caption: {
        en: 'Non-blocking toast in the bottom corner offering an Undo action.',
        uk: 'Неблокуючий тост у кутку екрана з кнопкою «Скасувати».',
      },
      captureNotes: {
        en: 'Capture a screen corner showing a live Toast notification.',
        uk: 'Зробіть знімок кута екрана з активним сповіщенням Toast.',
      },
      mockupKind: 'feedback',
    },
  ],
  'sidebar-nav': [
    {
      idSuffix: 'workspace-shell',
      priority: 'high',
      appName: INVENTED_PORTAL,
      screenTitle: { en: 'Main application sidebar', uk: 'Головне бічне меню застосунку' },
      caption: {
        en: 'Grouped workspace navigation with active route indicator and responsive collapse.',
        uk: 'Згрупована навігація з активним маршрутом і адаптивним згортанням.',
      },
      captureNotes: {
        en: 'Capture the left sidebar navigation alongside a sample workspace screen.',
        uk: 'Зробіть знімок бічної навігації поруч із вигаданим робочим екраном.',
      },
      mockupKind: 'navigation',
    },
  ],
}

function defaultMockupKindForCategory(category: string, slug: string): MockupKind {
  if (/chart|sparkline|heatmap/.test(slug)) return 'chart'
  switch (category) {
    case 'Actions':
      return 'toolbar'
    case 'Forms':
      return 'form'
    case 'Data Display':
      return 'table'
    case 'Overlay':
      return 'overlay'
    case 'Navigation':
      return 'navigation'
    case 'Feedback':
      return 'feedback'
    default:
      return 'layout'
  }
}

/**
 * Returns screenshot slots for any registry component.
 * Components without a curated slot automatically receive an invented placeholder slot
 * so new components appear in the showcase and owner checklist by themselves.
 */
export function getAppShowcaseSlots(entry: Pick<ComponentEntry, 'slug' | 'name' | 'category'>): AppScreenshotSlot[] {
  const curated = CURATED_SLOTS[entry.slug]
  if (curated && curated.length > 0) {
    return curated.map(cfg => ({
      id: `${entry.slug}-${cfg.idSuffix}`,
      slug: entry.slug,
      priority: cfg.priority ?? 'normal',
      appName: cfg.appName,
      screenTitle: cfg.screenTitle,
      caption: cfg.caption,
      suggestedFile: `playground/public/app-shots/${entry.slug}-${cfg.idSuffix}.png`,
      captureNotes: cfg.captureNotes,
      mockupKind: cfg.mockupKind,
      status: cfg.status ?? 'placeholder',
      imageSrc: cfg.imageSrc,
      imageAlt: cfg.imageAlt,
    }))
  }

  return [
    {
      id: `${entry.slug}-usage`,
      slug: entry.slug,
      priority: 'normal',
      appName: INVENTED_PORTAL,
      screenTitle: {
        en: `${entry.name} in context`,
        uk: `${entry.name} у контексті екрана`,
      },
      caption: {
        en: `Invented layout placeholder showing where ${entry.name} appears in a real application screen.`,
        uk: `Вигаданий макет, який показує місце ${entry.name} на екрані реального застосунку.`,
      },
      suggestedFile: `playground/public/app-shots/${entry.slug}-usage.png`,
      captureNotes: {
        en: `Capture a cropped screen showing ${entry.name} with synthetic data only (no names, emails, or tokens).`,
        uk: `Зробіть обрізаний знімок із ${entry.name} лише на вигаданих даних (без реальних імен, пошт і токенів).`,
      },
      mockupKind: defaultMockupKindForCategory(entry.category, entry.slug),
      status: 'placeholder',
    },
  ]
}

export function listAllAppShowcaseSlots(
  entries: readonly Pick<ComponentEntry, 'slug' | 'name' | 'category'>[],
): AppScreenshotSlot[] {
  return entries.flatMap(entry => getAppShowcaseSlots(entry))
}
