import type { Locale } from './i18n'

export const READY_SCREEN_SLUGS = [
  'screen-auth',
  'screen-list',
  'screen-detail',
  'screen-settings',
  'screen-members',
  'screen-approvals',
  'screen-dashboard',
  'screen-chat',
  'screen-files',
  'screen-notifications',
  'screen-audit-log',
  'screen-report',
  'screen-onboarding',
] as const

export type ReadyScreenSlug = (typeof READY_SCREEN_SLUGS)[number]
export type ScreenViewState = 'ready' | 'empty' | 'loading' | 'error'
export type AuthMode = 'signin' | 'signup' | 'reset' | 'code'
export type MemberRole = 'owner' | 'editor' | 'reviewer' | 'viewer'
export type ApprovalStatus = 'pending' | 'approved' | 'changes' | 'rejected'
export type AuditSeverity = 'info' | 'warning' | 'danger'
export type ReportPeriod = 'q1' | 'q2' | 'q3'

export interface ReadyScreenMeta {
  readonly slug: ReadyScreenSlug
  readonly itemNumber: number
  readonly name: string
  readonly nameUk: string
  readonly description: string
  readonly descriptionUk: string
  readonly components: readonly string[]
}

export const READY_SCREEN_META: readonly ReadyScreenMeta[] = [
  {
    slug: 'screen-auth',
    itemNumber: 695,
    name: 'Auth Screen',
    nameUk: 'Екран входу та реєстрації',
    description: 'Complete sign-in, sign-up, password reset, and 6-digit verification code screen with empty, loading, and error states.',
    descriptionUk: 'Повний екран входу, реєстрації, скидання пароля та перевірки 6-значного коду зі станами порожньо, завантаження й помилки.',
    components: ['Card', 'Tabs', 'Input', 'InputOTP', 'Checkbox', 'Button', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-list',
    itemNumber: 696,
    name: 'Filterable List',
    nameUk: 'Список із пошуком і фільтрами',
    description: 'Searchable, filterable collection screen with table, pagination, status chips, and empty, loading, and error states.',
    descriptionUk: 'Екран колекції з пошуком, фільтрами, таблицею, пагінацією, мітками стану та станами порожньо, завантаження й помилки.',
    components: ['SearchInput', 'Select', 'Chip', 'Pagination', 'Button', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-detail',
    itemNumber: 697,
    name: 'Detail Page',
    nameUk: 'Сторінка деталей',
    description: 'Record detail screen with breadcrumbs, summary actions, tabbed overview, key-value metadata, timeline history, and notes.',
    descriptionUk: 'Сторінка запису з навігаційним ланцюжком, діями, вкладками огляду, парами ключ-значення, історією та нотатками.',
    components: ['Breadcrumbs', 'Tabs', 'KeyValue', 'Timeline', 'Card', 'Chip', 'Textarea', 'Button', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-settings',
    itemNumber: 698,
    name: 'Settings Screen',
    nameUk: 'Налаштування з розділами',
    description: 'Sectioned workspace settings screen with dirty tracking, validation, saved confirmation, and reset controls.',
    descriptionUk: 'Екран налаштувань робочого простору з розділами, відстеженням незбережених змін, перевіркою, підтвердженням збереження та скиданням.',
    components: ['Tabs', 'Card', 'Input', 'Select', 'Switch', 'Button', 'Alert', 'Chip', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-members',
    itemNumber: 699,
    name: 'Members & Invitations',
    nameUk: 'Учасники та запрошення',
    description: 'Team roster and invitation management screen with role updates, invite form, copyable invite links, and revoke actions.',
    descriptionUk: 'Екран керування учасниками й запрошеннями зі зміною ролей, формою запрошення, копіюванням посилань і відкликанням.',
    components: ['Card', 'Input', 'Select', 'Button', 'CopyButton', 'Chip', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-approvals',
    itemNumber: 700,
    name: 'Approval Inbox',
    nameUk: 'Вхідні погодження',
    description: 'Two-pane approval queue with status filters, request review details, reviewer note validation, and approve or reject decisions.',
    descriptionUk: 'Двопанельна черга погоджень із фільтрами статусу, переглядом деталей, перевіркою коментаря та діями погодження або відхилення.',
    components: ['Card', 'Tabs', 'Chip', 'KeyValue', 'Textarea', 'Button', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-dashboard',
    itemNumber: 701,
    name: 'Analytics Dashboard',
    nameUk: 'Панель аналітики',
    description: 'Executive overview screen combining KPI stat cards, period filter, line, bar, and donut charts, and live status alerts.',
    descriptionUk: 'Оглядова панель із картками показників, вибором періоду, лінійною, стовпчастою та кільцевою діаграмами й сповіщеннями.',
    components: ['Stat', 'LineChart', 'BarChart', 'DonutChart', 'Card', 'Select', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-chat',
    itemNumber: 702,
    name: 'Assistant Chat',
    nameUk: 'Чат із джерелами',
    description: 'Interactive assistant conversation screen with cited sources, quick prompts, message retry, and empty, loading, and error states.',
    descriptionUk: 'Інтерактивний екран чату з помічником, посиланнями на джерела, швидкими підказками, повтором надсилання та станами порожньо, завантаження й помилки.',
    components: ['ChatMessageList', 'ChatMessage', 'Card', 'Button', 'CopyButton', 'Chip', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-files',
    itemNumber: 703,
    name: 'File Manager',
    nameUk: 'Файловий менеджер',
    description: 'Folder tree, breadcrumbs, local upload dropzone, searchable file list, and detail inspector with empty, loading, and error states.',
    descriptionUk: 'Дерево тек, навігаційний шлях, локальне завантаження файлів, пошук і перегляд деталей зі станами порожньо, завантаження й помилки.',
    components: ['TreeView', 'Upload', 'SearchInput', 'KeyValue', 'Card', 'Chip', 'Button', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-notifications',
    itemNumber: 704,
    name: 'Notification Settings',
    nameUk: 'Налаштування сповіщень',
    description: 'Notification preference matrix organized by event type and delivery channel with quiet hours, digest cadence, and saved state.',
    descriptionUk: 'Матриця налаштувань сповіщень за типами подій і каналами доставки з тихими годинами, періодичністю дайджесту та збереженням.',
    components: ['Card', 'Switch', 'Select', 'Button', 'Chip', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-audit-log',
    itemNumber: 705,
    name: 'Audit Log',
    nameUk: 'Журнал аудиту',
    description: 'Security and activity audit trail with search, severity filters, inspectable event metadata, and safe CSV or JSON export.',
    descriptionUk: 'Журнал подій безпеки та дій із пошуком, фільтрами серйозності, деталями події та безпечним експортом у CSV або JSON.',
    components: ['SearchInput', 'Select', 'Chip', 'KeyValue', 'CopyButton', 'Button', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-report',
    itemNumber: 706,
    name: 'Printable Report',
    nameUk: 'Звіт для друку',
    description: 'Structured summary report with print-friendly CSS rules, KPI strip, comparison chart, breakdown table, and print trigger.',
    descriptionUk: 'Структурований підсумковий звіт із друкованими стилями CSS, блоком показників, діаграмою, таблицею та кнопкою друку.',
    components: ['Card', 'Stat', 'BarChart', 'Select', 'Button', 'Chip', 'Alert', 'EmptyState', 'Skeleton'],
  },
  {
    slug: 'screen-onboarding',
    itemNumber: 707,
    name: 'First-Steps Checklist',
    nameUk: 'Чекліст перших кроків',
    description: 'Guided onboarding checklist with completion progress, expandable step actions, skip controls, and celebration state.',
    descriptionUk: 'Керований чекліст налаштування для нового користувача з прогресом виконання, діями кроків, пропуском і станом завершення.',
    components: ['Card', 'Progress', 'Checkbox', 'Button', 'Chip', 'Alert', 'EmptyState', 'Skeleton'],
  },
] as const

export function isReadyScreenSlug(slug: string): slug is ReadyScreenSlug {
  return (READY_SCREEN_SLUGS as readonly string[]).includes(slug)
}

export function getReadyScreenMeta(slug: ReadyScreenSlug): ReadyScreenMeta {
  return READY_SCREEN_META.find(item => item.slug === slug)!
}

export interface ScreenChromeCopy {
  readonly frameworkLabel: string
  readonly stateLabel: string
  readonly states: Record<ScreenViewState, string>
  readonly loadingText: string
  readonly errorTitle: string
  readonly errorDescription: string
  readonly retryAction: string
  readonly emptyRestoreAction: string
  readonly demoNotice: string
}

const chromeCopy: Record<Locale, ScreenChromeCopy> = {
  en: {
    frameworkLabel: 'Live framework',
    stateLabel: 'Screen state',
    states: {
      ready: 'Ready',
      empty: 'Empty',
      loading: 'Loading',
      error: 'Error',
    },
    loadingText: 'Loading screen data…',
    errorTitle: 'Could not load this screen',
    errorDescription: 'Simulated connection error. No request was sent; retry restores the sample data.',
    retryAction: 'Retry',
    emptyRestoreAction: 'Load sample data',
    demoNotice: 'Sample data only — forms stay on this page and never submit anywhere.',
  },
  uk: {
    frameworkLabel: 'Живий фреймворк',
    stateLabel: 'Стан екрана',
    states: {
      ready: 'Готово',
      empty: 'Порожньо',
      loading: 'Завантаження',
      error: 'Помилка',
    },
    loadingText: 'Завантаження даних екрана…',
    errorTitle: 'Не вдалося завантажити екран',
    errorDescription: 'Імітована помилка з’єднання. Запит нікуди не надсилався; повтор відновить демонстраційні дані.',
    retryAction: 'Спробувати ще раз',
    emptyRestoreAction: 'Завантажити приклади',
    demoNotice: 'Лише вигадані дані — форми залишаються на сторінці й нікуди не надсилаються.',
  },
}

export function getScreenChromeCopy(locale: Locale): ScreenChromeCopy {
  return chromeCopy[locale]
}

/* ── 695: Auth Screen ───────────────────────────────────── */

export interface AuthScreenCopy {
  readonly title: string
  readonly subtitle: string
  readonly tabs: Record<AuthMode, string>
  readonly emailLabel: string
  readonly emailPlaceholder: string
  readonly nameLabel: string
  readonly namePlaceholder: string
  readonly passwordLabel: string
  readonly confirmPasswordLabel: string
  readonly rememberLabel: string
  readonly otpLabel: string
  readonly otpHint: string
  readonly submitLabels: Record<AuthMode, string>
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly errors: {
    readonly emailInvalid: string
    readonly nameRequired: string
    readonly passwordShort: string
    readonly passwordMismatch: string
    readonly otpInvalid: string
  }
  readonly success: Record<AuthMode, (email: string) => string>
}

const authCopy: Record<Locale, AuthScreenCopy> = {
  en: {
    title: 'Northstar Campus account',
    subtitle: 'Switch between sign-in, sign-up, new password, and 6-digit code check.',
    tabs: {
      signin: 'Sign in',
      signup: 'Sign up',
      reset: 'New password',
      code: 'Code check',
    },
    emailLabel: 'Work email',
    emailPlaceholder: 'olena.m@northstar.example',
    nameLabel: 'Full name',
    namePlaceholder: 'Olena Marchenko',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm new password',
    rememberLabel: 'Keep this browser signed in for 14 days',
    otpLabel: '6-digit verification code',
    otpHint: 'Demo code: enter any 6 digits (for example 482910).',
    submitLabels: {
      signin: 'Sign in',
      signup: 'Create account',
      reset: 'Save new password',
      code: 'Verify code',
    },
    emptyTitle: 'No sign-in methods enabled',
    emptyDescription: 'This workspace currently has all local sign-in options paused.',
    errors: {
      emailInvalid: 'Enter a valid email address with @ and a domain.',
      nameRequired: 'Enter your full name to create an account.',
      passwordShort: 'Password must be at least 8 characters with a digit.',
      passwordMismatch: 'Both password fields must match.',
      otpInvalid: 'Enter all 6 numeric digits to verify.',
    },
    success: {
      signin: email => `Signed in locally as ${email}. No credentials were transmitted.`,
      signup: email => `Account draft created for ${email}. Check the Code check tab next.`,
      reset: email => `Password updated locally for ${email}.`,
      code: email => `Verification code confirmed for ${email}.`,
    },
  },
  uk: {
    title: 'Обліковий запис Кампусу Нордстар',
    subtitle: 'Перемикайтеся між входом, реєстрацією, новим паролем і перевіркою 6-значного коду.',
    tabs: {
      signin: 'Вхід',
      signup: 'Реєстрація',
      reset: 'Новий пароль',
      code: 'Код перевірки',
    },
    emailLabel: 'Робоча електронна пошта',
    emailPlaceholder: 'olena.m@northstar.example',
    nameLabel: 'Повне ім’я',
    namePlaceholder: 'Олена Марченко',
    passwordLabel: 'Пароль',
    confirmPasswordLabel: 'Підтвердьте новий пароль',
    rememberLabel: 'Залишатися в системі на цьому пристрої 14 днів',
    otpLabel: '6-значний код підтвердження',
    otpHint: 'Демо-код: введіть будь-які 6 цифр (наприклад, 482910).',
    submitLabels: {
      signin: 'Увійти',
      signup: 'Створити акаунт',
      reset: 'Зберегти новий пароль',
      code: 'Перевірити код',
    },
    emptyTitle: 'Способи входу вимкнено',
    emptyDescription: 'У цьому просторі тимчасово призупинено всі локальні варіанти входу.',
    errors: {
      emailInvalid: 'Введіть коректну адресу електронної пошти із символом @ та доменом.',
      nameRequired: 'Введіть повне ім’я для створення облікового запису.',
      passwordShort: 'Пароль має містити щонайменше 8 символів і цифру.',
      passwordMismatch: 'Поля пароля повинні збігатися.',
      otpInvalid: 'Введіть усі 6 цифр коду для перевірки.',
    },
    success: {
      signin: email => `Локальний вхід виконано для ${email}. Дані нікуди не надсилалися.`,
      signup: email => `Чернетку акаунта створено для ${email}. Перейдіть до вкладки перевірки коду.`,
      reset: email => `Пароль оновлено локально для ${email}.`,
      code: email => `Код перевірки підтверджено для ${email}.`,
    },
  },
}

export function getAuthCopy(locale: Locale): AuthScreenCopy {
  return authCopy[locale]
}

export interface AuthValidationInput {
  mode: AuthMode
  email: string
  name: string
  password: string
  confirmPassword: string
  otp: string
}

export interface AuthValidationResult {
  valid: boolean
  message: string
}

export function validateAuthSubmission(input: AuthValidationInput, locale: Locale): AuthValidationResult {
  const copy = getAuthCopy(locale)
  const email = input.email.trim()
  if (input.mode !== 'code' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, message: copy.errors.emailInvalid }
  }
  if (input.mode === 'signup' && input.name.trim().length < 2) {
    return { valid: false, message: copy.errors.nameRequired }
  }
  if (input.mode === 'signin' || input.mode === 'signup' || input.mode === 'reset') {
    if (input.password.length < 8 || !/\d/.test(input.password)) {
      return { valid: false, message: copy.errors.passwordShort }
    }
  }
  if (input.mode === 'reset' && input.password !== input.confirmPassword) {
    return { valid: false, message: copy.errors.passwordMismatch }
  }
  if (input.mode === 'code' && !/^\d{6}$/.test(input.otp.trim())) {
    return { valid: false, message: copy.errors.otpInvalid }
  }
  return { valid: true, message: copy.success[input.mode](email || copy.emailPlaceholder) }
}

/* ── 696: Filterable List ───────────────────────────────── */

export type CourseStatus = 'active' | 'draft' | 'archived'

export interface CourseRecord {
  readonly id: string
  readonly code: string
  readonly title: string
  readonly department: string
  readonly instructor: string
  readonly enrolled: number
  readonly status: CourseStatus
}

export interface ListScreenCopy {
  readonly title: string
  readonly subtitle: string
  readonly searchLabel: string
  readonly searchPlaceholder: string
  readonly statusLabel: string
  readonly departmentLabel: string
  readonly allOption: string
  readonly statuses: Record<CourseStatus, string>
  readonly columns: {
    readonly course: string
    readonly department: string
    readonly instructor: string
    readonly enrolled: string
    readonly status: string
  }
  readonly summary: (shown: number, total: number) => string
  readonly clearFilters: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly noMatchesTitle: string
  readonly noMatchesDescription: string
}

const listItemsEn: readonly CourseRecord[] = [
  { id: 'c-1', code: 'CS-101', title: 'Foundations of Algorithms', department: 'Computing', instructor: 'Olena Marchenko', enrolled: 124, status: 'active' },
  { id: 'c-2', code: 'DS-204', title: 'Applied Statistics', department: 'Data Science', instructor: 'Taras Hrytsenko', enrolled: 88, status: 'active' },
  { id: 'c-3', code: 'UX-112', title: 'Accessible Interface Design', department: 'Design', instructor: 'Iryna Savchenko', enrolled: 64, status: 'active' },
  { id: 'c-4', code: 'SE-310', title: 'Distributed Systems Lab', department: 'Computing', instructor: 'Bohdan Kovalchuk', enrolled: 42, status: 'draft' },
  { id: 'c-5', code: 'DS-118', title: 'Data Visualisation Studio', department: 'Data Science', instructor: 'Sofiia Melnyk', enrolled: 57, status: 'active' },
  { id: 'c-6', code: 'UX-220', title: 'Design Systems Architecture', department: 'Design', instructor: 'Iryna Savchenko', enrolled: 39, status: 'draft' },
  { id: 'c-7', code: 'CS-199', title: 'Legacy Compilers Seminar', department: 'Computing', instructor: 'Dmytro Bondar', enrolled: 18, status: 'archived' },
  { id: 'c-8', code: 'PM-105', title: 'Product Discovery Workshop', department: 'Design', instructor: 'Olena Marchenko', enrolled: 71, status: 'active' },
]

const listItemsUk: readonly CourseRecord[] = [
  { id: 'c-1', code: 'CS-101', title: 'Основи алгоритмів', department: 'Інформатика', instructor: 'Олена Марченко', enrolled: 124, status: 'active' },
  { id: 'c-2', code: 'DS-204', title: 'Прикладна статистика', department: 'Наука про дані', instructor: 'Тарас Гриценко', enrolled: 88, status: 'active' },
  { id: 'c-3', code: 'UX-112', title: 'Доступне проєктування інтерфейсів', department: 'Дизайн', instructor: 'Ірина Савченко', enrolled: 64, status: 'active' },
  { id: 'c-4', code: 'SE-310', title: 'Практикум розподілених систем', department: 'Інформатика', instructor: 'Богдан Ковальчук', enrolled: 42, status: 'draft' },
  { id: 'c-5', code: 'DS-118', title: 'Студія візуалізації даних', department: 'Наука про дані', instructor: 'Софія Мельник', enrolled: 57, status: 'active' },
  { id: 'c-6', code: 'UX-220', title: 'Архітектура дизайн-систем', department: 'Дизайн', instructor: 'Ірина Савченко', enrolled: 39, status: 'draft' },
  { id: 'c-7', code: 'CS-199', title: 'Семінар зі старих компіляторів', department: 'Інформатика', instructor: 'Дмитро Бондар', enrolled: 18, status: 'archived' },
  { id: 'c-8', code: 'PM-105', title: 'Майстерня дослідження продукту', department: 'Дизайн', instructor: 'Олена Марченко', enrolled: 71, status: 'active' },
]

const listCopy: Record<Locale, ListScreenCopy> = {
  en: {
    title: 'Course directory',
    subtitle: 'Search, filter by status or department, and page through results.',
    searchLabel: 'Search courses',
    searchPlaceholder: 'Search by title, code, or instructor…',
    statusLabel: 'Status',
    departmentLabel: 'Department',
    allOption: 'All',
    statuses: { active: 'Active', draft: 'Draft', archived: 'Archived' },
    columns: { course: 'Course', department: 'Department', instructor: 'Instructor', enrolled: 'Enrolled', status: 'Status' },
    summary: (shown, total) => `Showing ${shown} of ${total} courses`,
    clearFilters: 'Clear filters',
    emptyTitle: 'No courses in this term',
    emptyDescription: 'Create a course or load sample records to populate the directory.',
    noMatchesTitle: 'No matching courses',
    noMatchesDescription: 'Try another search query or reset the active filters.',
  },
  uk: {
    title: 'Каталог курсів',
    subtitle: 'Шукайте, фільтруйте за статусом чи кафедрою та гортайте сторінки.',
    searchLabel: 'Пошук курсів',
    searchPlaceholder: 'Назва, код або викладач…',
    statusLabel: 'Статус',
    departmentLabel: 'Кафедра',
    allOption: 'Усі',
    statuses: { active: 'Активний', draft: 'Чернетка', archived: 'Архів' },
    columns: { course: 'Курс', department: 'Кафедра', instructor: 'Викладач', enrolled: 'Студенти', status: 'Статус' },
    summary: (shown, total) => `Показано ${shown} із ${total} курсів`,
    clearFilters: 'Скинути фільтри',
    emptyTitle: 'У цьому семестрі курсів ще немає',
    emptyDescription: 'Створіть курс або завантажте демонстраційні записи.',
    noMatchesTitle: 'Збігів не знайдено',
    noMatchesDescription: 'Спробуйте інший запит або скиньте активні фільтри.',
  },
}

export function getListData(locale: Locale): { copy: ListScreenCopy; items: readonly CourseRecord[] } {
  return { copy: listCopy[locale], items: locale === 'uk' ? listItemsUk : listItemsEn }
}

export interface ListFilterState {
  query: string
  status: string
  department: string
  page: number
  pageSize: number
}

export interface ListFilterResult {
  filtered: readonly CourseRecord[]
  pageItems: readonly CourseRecord[]
  page: number
  totalPages: number
}

export function filterAndPaginateCourses(items: readonly CourseRecord[], filter: ListFilterState): ListFilterResult {
  const q = filter.query.trim().toLocaleLowerCase()
  const filtered = items.filter(item => {
    if (filter.status && filter.status !== 'all' && item.status !== filter.status) return false
    if (filter.department && filter.department !== 'all' && item.department !== filter.department) return false
    if (!q) return true
    return (
      item.title.toLocaleLowerCase().includes(q)
      || item.code.toLocaleLowerCase().includes(q)
      || item.instructor.toLocaleLowerCase().includes(q)
      || item.department.toLocaleLowerCase().includes(q)
    )
  })
  const pageSize = Math.max(1, filter.pageSize)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const page = Math.min(Math.max(1, filter.page), totalPages)
  const start = (page - 1) * pageSize
  return {
    filtered,
    pageItems: filtered.slice(start, start + pageSize),
    page,
    totalPages,
  }
}

/* ── 697: Detail Page ───────────────────────────────────── */

export interface DetailTimelineEntry {
  readonly id: string
  readonly time: string
  readonly title: string
  readonly detail: string
}

export interface DetailScreenData {
  readonly breadcrumbs: readonly string[]
  readonly title: string
  readonly code: string
  readonly statusActive: string
  readonly statusArchived: string
  readonly summary: string
  readonly primaryAction: string
  readonly archiveAction: string
  readonly restoreAction: string
  readonly tabs: { readonly overview: string; readonly history: string; readonly notes: string }
  readonly metadata: readonly { readonly label: string; readonly value: string }[]
  readonly history: readonly DetailTimelineEntry[]
  readonly initialNotes: readonly { readonly id: string; readonly author: string; readonly text: string }[]
  readonly noteLabel: string
  readonly notePlaceholder: string
  readonly addNoteAction: string
  readonly noteEmptyError: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly publishedFeedback: string
  readonly archivedFeedback: string
}

const detailData: Record<Locale, DetailScreenData> = {
  en: {
    breadcrumbs: ['Courses', 'Design', 'UX-112'],
    title: 'Accessible Interface Design',
    code: 'UX-112',
    statusActive: 'Published',
    statusArchived: 'Archived',
    summary: 'Semester syllabus, enrolled cohort metadata, change history, and internal reviewer notes.',
    primaryAction: 'Publish update',
    archiveAction: 'Archive course',
    restoreAction: 'Restore course',
    tabs: { overview: 'Overview', history: 'History', notes: 'Notes' },
    metadata: [
      { label: 'Instructor', value: 'Iryna Savchenko' },
      { label: 'Schedule', value: 'Tue & Thu · 10:00–11:30' },
      { label: 'Enrolled students', value: '64 / 70 seats' },
      { label: 'Credits', value: '4.0 ECTS' },
      { label: 'Room', value: 'Building B, Studio 204' },
      { label: 'Last reviewed', value: '18 December 2026' },
    ],
    history: [
      { id: 'h-1', time: 'Today, 09:40', title: 'Accessibility rubric updated', detail: 'Iryna Savchenko added keyboard checklist criteria.' },
      { id: 'h-2', time: 'Yesterday, 16:15', title: 'Seat cap raised to 70', detail: 'Taras Hrytsenko approved 10 additional lab seats.' },
      { id: 'h-3', time: '14 Dec, 11:05', title: 'Syllabus published', detail: 'Course opened for spring registration.' },
    ],
    initialNotes: [
      { id: 'n-1', author: 'Olena Marchenko', text: 'Captioning equipment for Studio 204 is reserved for week 1.' },
    ],
    noteLabel: 'Add internal note',
    notePlaceholder: 'Write a note for the teaching team…',
    addNoteAction: 'Add note',
    noteEmptyError: 'Enter a note before saving.',
    emptyTitle: 'Record not selected',
    emptyDescription: 'Choose a course record to inspect its overview, history, and notes.',
    publishedFeedback: 'Course update saved locally.',
    archivedFeedback: 'Course status changed.',
  },
  uk: {
    breadcrumbs: ['Курси', 'Дизайн', 'UX-112'],
    title: 'Доступне проєктування інтерфейсів',
    code: 'UX-112',
    statusActive: 'Опубліковано',
    statusArchived: 'В архіві',
    summary: 'Силабус семестру, метадані групи, історія змін і внутрішні нотатки команди.',
    primaryAction: 'Опублікувати оновлення',
    archiveAction: 'Архівувати курс',
    restoreAction: 'Відновити курс',
    tabs: { overview: 'Огляд', history: 'Історія', notes: 'Нотатки' },
    metadata: [
      { label: 'Викладач', value: 'Ірина Савченко' },
      { label: 'Розклад', value: 'Вт і Чт · 10:00–11:30' },
      { label: 'Записані студенти', value: '64 / 70 місць' },
      { label: 'Кредити', value: '4.0 ECTS' },
      { label: 'Аудиторія', value: 'Корпус Б, студія 204' },
      { label: 'Остання перевірка', value: '18 грудня 2026' },
    ],
    history: [
      { id: 'h-1', time: 'Сьогодні, 09:40', title: 'Оновлено рубрику доступності', detail: 'Ірина Савченко додала критерії клавіатурної навігації.' },
      { id: 'h-2', time: 'Учора, 16:15', title: 'Ліміт місць збільшено до 70', detail: 'Тарас Гриценко погодив 10 додаткових місць у лабораторії.' },
      { id: 'h-3', time: '14 груд, 11:05', title: 'Силабус опубліковано', detail: 'Курс відкрито для весняного запису.' },
    ],
    initialNotes: [
      { id: 'n-1', author: 'Олена Марченко', text: 'Обладнання для субтитрування в студії 204 зарезервовано на 1-й тиждень.' },
    ],
    noteLabel: 'Додати внутрішню нотатку',
    notePlaceholder: 'Напишіть нотатку для викладацької команди…',
    addNoteAction: 'Додати нотатку',
    noteEmptyError: 'Введіть текст нотатки перед збереженням.',
    emptyTitle: 'Запис не вибрано',
    emptyDescription: 'Оберіть запис курсу, щоб переглянути огляд, історію та нотатки.',
    publishedFeedback: 'Оновлення курсу збережено локально.',
    archivedFeedback: 'Статус курсу змінено.',
  },
}

export function getDetailData(locale: Locale): DetailScreenData {
  return detailData[locale]
}

/* ── 698: Settings Screen ───────────────────────────────── */

export interface SettingsValues {
  workspaceName: string
  supportEmail: string
  timezone: string
  publicCatalog: boolean
  autoArchive: boolean
  enforceTwoFactor: boolean
}

export interface SettingsScreenData {
  readonly title: string
  readonly subtitle: string
  readonly sections: { readonly general: string; readonly security: string }
  readonly fields: {
    readonly workspaceName: string
    readonly supportEmail: string
    readonly timezone: string
    readonly publicCatalog: string
    readonly autoArchive: string
    readonly enforceTwoFactor: string
  }
  readonly timezones: readonly { readonly value: string; readonly label: string }[]
  readonly defaults: SettingsValues
  readonly saveAction: string
  readonly resetAction: string
  readonly unsavedBadge: string
  readonly savedBadge: string
  readonly savedMessage: string
  readonly resetMessage: string
  readonly invalidNameError: string
  readonly emptyTitle: string
  readonly emptyDescription: string
}

const settingsData: Record<Locale, SettingsScreenData> = {
  en: {
    title: 'Workspace settings',
    subtitle: 'Manage workspace identity, defaults, and security rules with clear saved feedback.',
    sections: { general: 'General', security: 'Access & security' },
    fields: {
      workspaceName: 'Workspace name',
      supportEmail: 'Support email',
      timezone: 'Default time zone',
      publicCatalog: 'Show course catalog to guests',
      autoArchive: 'Auto-archive terms after 90 days',
      enforceTwoFactor: 'Require 6-digit verification code for editors',
    },
    timezones: [
      { value: 'Europe/Kyiv', label: 'Europe/Kyiv (UTC+2)' },
      { value: 'Europe/Warsaw', label: 'Europe/Warsaw (UTC+1)' },
      { value: 'UTC', label: 'UTC (UTC+0)' },
    ],
    defaults: {
      workspaceName: 'Northstar Campus',
      supportEmail: 'helpdesk@northstar.example',
      timezone: 'Europe/Kyiv',
      publicCatalog: true,
      autoArchive: false,
      enforceTwoFactor: true,
    },
    saveAction: 'Save changes',
    resetAction: 'Discard changes',
    unsavedBadge: 'Unsaved changes',
    savedBadge: 'All changes saved',
    savedMessage: 'Settings saved locally for this session.',
    resetMessage: 'Reverted to the last saved settings.',
    invalidNameError: 'Workspace name cannot be empty.',
    emptyTitle: 'No editable settings',
    emptyDescription: 'You need workspace administrator access to configure these sections.',
  },
  uk: {
    title: 'Налаштування простору',
    subtitle: 'Керуйте назвою, типовими параметрами та правилами безпеки з чітким станом збереження.',
    sections: { general: 'Загальні', security: 'Доступ і безпека' },
    fields: {
      workspaceName: 'Назва простору',
      supportEmail: 'Пошта підтримки',
      timezone: 'Часовий пояс',
      publicCatalog: 'Показувати каталог курсів гостям',
      autoArchive: 'Автоматично архівувати семестри через 90 днів',
      enforceTwoFactor: 'Вимагати 6-значний код для редакторів',
    },
    timezones: [
      { value: 'Europe/Kyiv', label: 'Europe/Kyiv (UTC+2)' },
      { value: 'Europe/Warsaw', label: 'Europe/Warsaw (UTC+1)' },
      { value: 'UTC', label: 'UTC (UTC+0)' },
    ],
    defaults: {
      workspaceName: 'Кампус Нордстар',
      supportEmail: 'helpdesk@northstar.example',
      timezone: 'Europe/Kyiv',
      publicCatalog: true,
      autoArchive: false,
      enforceTwoFactor: true,
    },
    saveAction: 'Зберегти зміни',
    resetAction: 'Скасувати зміни',
    unsavedBadge: 'Є незбережені зміни',
    savedBadge: 'Усі зміни збережено',
    savedMessage: 'Налаштування збережено локально для цієї сесії.',
    resetMessage: 'Повернуто останні збережені налаштування.',
    invalidNameError: 'Назва простору не може бути порожньою.',
    emptyTitle: 'Немає доступних налаштувань',
    emptyDescription: 'Для редагування цих розділів потрібні права адміністратора простору.',
  },
}

export function getSettingsData(locale: Locale): SettingsScreenData {
  return settingsData[locale]
}

export function areSettingsEqual(a: SettingsValues, b: SettingsValues): boolean {
  return (
    a.workspaceName === b.workspaceName
    && a.supportEmail === b.supportEmail
    && a.timezone === b.timezone
    && a.publicCatalog === b.publicCatalog
    && a.autoArchive === b.autoArchive
    && a.enforceTwoFactor === b.enforceTwoFactor
  )
}

/* ── 699: Members & Invitations ─────────────────────────── */

export interface TeamMember {
  readonly id: string
  readonly name: string
  readonly email: string
  readonly role: MemberRole
}

export interface TeamInvite {
  readonly id: string
  readonly email: string
  readonly role: MemberRole
  readonly inviteUrl: string
}

export interface MembersScreenData {
  readonly title: string
  readonly subtitle: string
  readonly inviteHeading: string
  readonly emailLabel: string
  readonly emailPlaceholder: string
  readonly roleLabel: string
  readonly inviteAction: string
  readonly membersHeading: string
  readonly pendingHeading: string
  readonly roles: Record<MemberRole, string>
  readonly copyLinkLabel: string
  readonly copiedLabel: string
  readonly revokeAction: string
  readonly removeAction: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly invalidEmailError: string
  readonly duplicateEmailError: string
  readonly invitedFeedback: (email: string) => string
  readonly revokedFeedback: (email: string) => string
  readonly roleChangedFeedback: (name: string, role: string) => string
  readonly initialMembers: readonly TeamMember[]
  readonly initialInvites: readonly TeamInvite[]
}

const membersData: Record<Locale, MembersScreenData> = {
  en: {
    title: 'Members & invitations',
    subtitle: 'Manage roles for active members and track pending invitations.',
    inviteHeading: 'Invite a teammate',
    emailLabel: 'Email address',
    emailPlaceholder: 'new.member@northstar.example',
    roleLabel: 'Role',
    inviteAction: 'Send invite',
    membersHeading: 'Active members',
    pendingHeading: 'Pending invitations',
    roles: { owner: 'Owner', editor: 'Editor', reviewer: 'Reviewer', viewer: 'Viewer' },
    copyLinkLabel: 'Copy invite link',
    copiedLabel: 'Copied',
    revokeAction: 'Revoke',
    removeAction: 'Remove',
    emptyTitle: 'No members in this workspace',
    emptyDescription: 'Send the first invitation to collaborate on courses and reviews.',
    invalidEmailError: 'Enter a valid email address before sending an invite.',
    duplicateEmailError: 'This address already belongs to a member or pending invite.',
    invitedFeedback: email => `Created local invite for ${email}. No email was sent.`,
    revokedFeedback: email => `Revoked invitation for ${email}.`,
    roleChangedFeedback: (name, role) => `Updated ${name} to ${role}.`,
    initialMembers: [
      { id: 'm-1', name: 'Olena Marchenko', email: 'olena.m@northstar.example', role: 'owner' },
      { id: 'm-2', name: 'Taras Hrytsenko', email: 'taras.h@northstar.example', role: 'editor' },
      { id: 'm-3', name: 'Iryna Savchenko', email: 'iryna.s@northstar.example', role: 'reviewer' },
    ],
    initialInvites: [
      { id: 'i-1', email: 'sofiia.m@northstar.example', role: 'editor', inviteUrl: 'https://northstar.example/invite/demo-7041' },
    ],
  },
  uk: {
    title: 'Учасники та запрошення',
    subtitle: 'Керуйте ролями активних учасників і відстежуйте надіслані запрошення.',
    inviteHeading: 'Запросити колегу',
    emailLabel: 'Електронна пошта',
    emailPlaceholder: 'new.member@northstar.example',
    roleLabel: 'Роль',
    inviteAction: 'Створити запрошення',
    membersHeading: 'Активні учасники',
    pendingHeading: 'Очікують підтвердження',
    roles: { owner: 'Власник', editor: 'Редактор', reviewer: 'Рецензент', viewer: 'Глядач' },
    copyLinkLabel: 'Копіювати посилання',
    copiedLabel: 'Скопійовано',
    revokeAction: 'Відкликати',
    removeAction: 'Видалити',
    emptyTitle: 'У просторі ще немає учасників',
    emptyDescription: 'Створіть перше запрошення для спільної роботи над курсами.',
    invalidEmailError: 'Введіть коректну адресу електронної пошти перед запрошенням.',
    duplicateEmailError: 'Ця адреса вже є серед учасників або активних запрошень.',
    invitedFeedback: email => `Створено локальне запрошення для ${email}. Лист нікуди не надсилався.`,
    revokedFeedback: email => `Запрошення для ${email} відкликано.`,
    roleChangedFeedback: (name, role) => `Роль для ${name} змінено на «${role}».`,
    initialMembers: [
      { id: 'm-1', name: 'Олена Марченко', email: 'olena.m@northstar.example', role: 'owner' },
      { id: 'm-2', name: 'Тарас Гриценко', email: 'taras.h@northstar.example', role: 'editor' },
      { id: 'm-3', name: 'Ірина Савченко', email: 'iryna.s@northstar.example', role: 'reviewer' },
    ],
    initialInvites: [
      { id: 'i-1', email: 'sofiia.m@northstar.example', role: 'editor', inviteUrl: 'https://northstar.example/invite/demo-7041' },
    ],
  },
}

export function getMembersData(locale: Locale): MembersScreenData {
  return membersData[locale]
}

export function validateNewInvite(
  email: string,
  members: readonly TeamMember[],
  invites: readonly TeamInvite[],
  locale: Locale,
): string | null {
  const copy = getMembersData(locale)
  const normalized = email.trim().toLocaleLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return copy.invalidEmailError
  const exists = members.some(m => m.email.toLocaleLowerCase() === normalized)
    || invites.some(i => i.email.toLocaleLowerCase() === normalized)
  if (exists) return copy.duplicateEmailError
  return null
}

/* ── 700: Approval Inbox ────────────────────────────────── */

export interface ApprovalRequest {
  readonly id: string
  readonly title: string
  readonly requester: string
  readonly category: string
  readonly submittedAt: string
  readonly amount: string
  readonly summary: string
  readonly status: ApprovalStatus
}

export interface ApprovalsScreenData {
  readonly title: string
  readonly subtitle: string
  readonly filters: { readonly all: string; readonly pending: string; readonly decided: string }
  readonly statuses: Record<ApprovalStatus, string>
  readonly fields: { readonly requester: string; readonly category: string; readonly submitted: string; readonly impact: string }
  readonly noteLabel: string
  readonly notePlaceholder: string
  readonly noteRequiredError: string
  readonly approveAction: string
  readonly changesAction: string
  readonly rejectAction: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly decisionFeedback: (title: string, status: string) => string
  readonly initialItems: readonly ApprovalRequest[]
}

const approvalsData: Record<Locale, ApprovalsScreenData> = {
  en: {
    title: 'Approval inbox',
    subtitle: 'Review pending requests, inspect context, and record decisions with a note.',
    filters: { all: 'All', pending: 'Pending', decided: 'Decided' },
    statuses: { pending: 'Pending', approved: 'Approved', changes: 'Changes requested', rejected: 'Rejected' },
    fields: { requester: 'Requester', category: 'Category', submitted: 'Submitted', impact: 'Budget / scope' },
    noteLabel: 'Reviewer note',
    notePlaceholder: 'Required when requesting changes or rejecting…',
    noteRequiredError: 'Add a short reason before requesting changes or rejecting.',
    approveAction: 'Approve',
    changesAction: 'Request changes',
    rejectAction: 'Reject',
    emptyTitle: 'Approval inbox is clear',
    emptyDescription: 'Every pending request has been reviewed.',
    decisionFeedback: (title, status) => `Marked “${title}” as ${status}.`,
    initialItems: [
      { id: 'ap-1', title: 'Spring lab hardware refresh', requester: 'Bohdan Kovalchuk', category: 'Equipment', submittedAt: 'Today, 09:10', amount: '42,000 UAH', summary: 'Replace 12 keyboards and USB-C docks in Lab 302 before spring term.', status: 'pending' },
      { id: 'ap-2', title: 'External accessibility audit', requester: 'Iryna Savchenko', category: 'Quality', submittedAt: 'Yesterday, 17:20', amount: '28,500 UAH', summary: 'Screen-reader and keyboard walkthrough across 4 student portals.', status: 'pending' },
      { id: 'ap-3', title: 'Guest lecture recording license', requester: 'Taras Hrytsenko', category: 'Media', submittedAt: '19 Dec, 14:05', amount: '9,200 UAH', summary: 'Annual captioning and transcript export add-on for seminar videos.', status: 'approved' },
    ],
  },
  uk: {
    title: 'Вхідні погодження',
    subtitle: 'Переглядайте запити в черзі, перевіряйте деталі та фіксуйте рішення з коментарем.',
    filters: { all: 'Усі', pending: 'Очікують', decided: 'Опрацьовані' },
    statuses: { pending: 'Очікує', approved: 'Погоджено', changes: 'На доопрацювання', rejected: 'Відхилено' },
    fields: { requester: 'Ініціатор', category: 'Категорія', submitted: 'Подано', impact: 'Бюджет / обсяг' },
    noteLabel: 'Коментар рецензента',
    notePlaceholder: 'Обов’язково для повернення на доопрацювання або відхилення…',
    noteRequiredError: 'Додайте коротке пояснення перед поверненням або відхиленням.',
    approveAction: 'Погодити',
    changesAction: 'На доопрацювання',
    rejectAction: 'Відхилити',
    emptyTitle: 'Черга погоджень порожня',
    emptyDescription: 'Усі запити вже опрацьовано.',
    decisionFeedback: (title, status) => `Запит «${title}» позначено як «${status}».`,
    initialItems: [
      { id: 'ap-1', title: 'Оновлення обладнання лабораторії', requester: 'Богдан Ковальчук', category: 'Обладнання', submittedAt: 'Сьогодні, 09:10', amount: '42 000 ₴', summary: 'Заміна 12 клавіатур і док-станцій USB-C в аудиторії 302 перед семестром.', status: 'pending' },
      { id: 'ap-2', title: 'Зовнішній аудит доступності', requester: 'Ірина Савченко', category: 'Якість', submittedAt: 'Учора, 17:20', amount: '28 500 ₴', summary: 'Перевірка читачами екрана й клавіатурою для 4 студентських порталів.', status: 'pending' },
      { id: 'ap-3', title: 'Ліцензія запису гостьових лекцій', requester: 'Тарас Гриценко', category: 'Медіа', submittedAt: '19 груд, 14:05', amount: '9 200 ₴', summary: 'Річний пакет субтитрів і транскриптів для семінарських відео.', status: 'approved' },
    ],
  },
}

export function getApprovalsData(locale: Locale): ApprovalsScreenData {
  return approvalsData[locale]
}

export function applyApprovalDecision(
  items: readonly ApprovalRequest[],
  id: string,
  nextStatus: ApprovalStatus,
  note: string,
  locale: Locale,
): { items: readonly ApprovalRequest[]; error: string | null; feedback: string | null } {
  const copy = getApprovalsData(locale)
  if ((nextStatus === 'changes' || nextStatus === 'rejected') && note.trim().length < 3) {
    return { items, error: copy.noteRequiredError, feedback: null }
  }
  const target = items.find(item => item.id === id)
  if (!target) return { items, error: null, feedback: null }
  const updated = items.map(item => (item.id === id ? { ...item, status: nextStatus } : item))
  return {
    items: updated,
    error: null,
    feedback: copy.decisionFeedback(target.title, copy.statuses[nextStatus]),
  }
}

/* ── 701: Dashboard ─────────────────────────────────────── */

export type DashboardPeriod = '7d' | '30d' | '90d'

export interface DashboardDataset {
  readonly kpis: readonly {
    readonly label: string
    readonly value: string
    readonly trend: string
    readonly direction: 'up' | 'down' | 'neutral'
    readonly tone: 'primary' | 'success' | 'warning' | 'secondary'
  }[]
  readonly categories: readonly string[]
  readonly lineSeries: readonly { readonly name: string; readonly values: readonly number[] }[]
  readonly barCategories: readonly string[]
  readonly barSeries: readonly { readonly name: string; readonly values: readonly number[] }[]
  readonly donutSlices: readonly { readonly name: string; readonly value: number }[]
}

export interface DashboardScreenData {
  readonly title: string
  readonly subtitle: string
  readonly periodLabel: string
  readonly periods: Record<DashboardPeriod, string>
  readonly lineChartTitle: string
  readonly barChartTitle: string
  readonly donutChartTitle: string
  readonly alertTitle: string
  readonly alertBody: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly datasets: Record<DashboardPeriod, DashboardDataset>
}

const dashboardData: Record<Locale, DashboardScreenData> = {
  en: {
    title: 'Operations dashboard',
    subtitle: 'Track enrolment velocity, completion rates, and department distribution.',
    periodLabel: 'Period',
    periods: { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days' },
    lineChartTitle: 'Weekly active learners',
    barChartTitle: 'Submissions by department',
    donutChartTitle: 'Course status share',
    alertTitle: 'Grading deadline approaching',
    alertBody: '14 lab assignments await review before Friday 18:00.',
    emptyTitle: 'No metrics recorded for this period',
    emptyDescription: 'Select another date range or load sample telemetry.',
    datasets: {
      '7d': {
        kpis: [
          { label: 'Active learners', value: '1,240', trend: '+8% vs prior week', direction: 'up', tone: 'primary' },
          { label: 'Completion rate', value: '91%', trend: '+2.4% this week', direction: 'up', tone: 'success' },
          { label: 'Pending reviews', value: '14', trend: '5 fewer than Mon', direction: 'down', tone: 'warning' },
          { label: 'Avg response', value: '1.8 h', trend: 'Within 2h target', direction: 'neutral', tone: 'secondary' },
        ],
        categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        lineSeries: [
          { name: 'Learners', values: [310, 420, 390, 460, 480, 290, 260] },
          { name: 'Submissions', values: [120, 180, 175, 210, 230, 110, 95] },
        ],
        barCategories: ['Computing', 'Data', 'Design', 'Product'],
        barSeries: [{ name: 'Completed', values: [148, 112, 94, 68] }],
        donutSlices: [
          { name: 'Active', value: 24 },
          { name: 'Draft', value: 7 },
          { name: 'Archived', value: 5 },
        ],
      },
      '30d': {
        kpis: [
          { label: 'Active learners', value: '3,890', trend: '+12% vs prior month', direction: 'up', tone: 'primary' },
          { label: 'Completion rate', value: '88%', trend: '+1.6% this month', direction: 'up', tone: 'success' },
          { label: 'Pending reviews', value: '32', trend: '9 fewer than last mo', direction: 'down', tone: 'warning' },
          { label: 'Avg response', value: '2.1 h', trend: 'Steady', direction: 'neutral', tone: 'secondary' },
        ],
        categories: ['W1', 'W2', 'W3', 'W4'],
        lineSeries: [
          { name: 'Learners', values: [920, 1040, 1120, 1240] },
          { name: 'Submissions', values: [410, 470, 520, 580] },
        ],
        barCategories: ['Computing', 'Data', 'Design', 'Product'],
        barSeries: [{ name: 'Completed', values: [540, 420, 360, 250] }],
        donutSlices: [
          { name: 'Active', value: 28 },
          { name: 'Draft', value: 6 },
          { name: 'Archived', value: 8 },
        ],
      },
      '90d': {
        kpis: [
          { label: 'Active learners', value: '8,420', trend: '+19% vs last term', direction: 'up', tone: 'primary' },
          { label: 'Completion rate', value: '86%', trend: '+3.1% this term', direction: 'up', tone: 'success' },
          { label: 'Pending reviews', value: '41', trend: 'On track', direction: 'neutral', tone: 'warning' },
          { label: 'Avg response', value: '2.3 h', trend: '-18 min vs Q3', direction: 'down', tone: 'secondary' },
        ],
        categories: ['Oct', 'Nov', 'Dec'],
        lineSeries: [
          { name: 'Learners', values: [2610, 2890, 3120] },
          { name: 'Submissions', values: [1180, 1340, 1490] },
        ],
        barCategories: ['Computing', 'Data', 'Design', 'Product'],
        barSeries: [{ name: 'Completed', values: [1620, 1290, 1040, 740] }],
        donutSlices: [
          { name: 'Active', value: 34 },
          { name: 'Draft', value: 5 },
          { name: 'Archived', value: 11 },
        ],
      },
    },
  },
  uk: {
    title: 'Операційна панель',
    subtitle: 'Відстежуйте активність студентів, темпи виконання та розподіл за кафедрами.',
    periodLabel: 'Період',
    periods: { '7d': 'Останні 7 днів', '30d': 'Останні 30 днів', '90d': 'Останні 90 днів' },
    lineChartTitle: 'Активні студенти за період',
    barChartTitle: 'Здані роботи за кафедрами',
    donutChartTitle: 'Частка статусів курсів',
    alertTitle: 'Наближається дедлайн перевірки',
    alertBody: '14 лабораторних робіт очікують перевірки до п’ятниці 18:00.',
    emptyTitle: 'За цей період показників немає',
    emptyDescription: 'Оберіть інший проміжок або завантажте демонстраційні дані.',
    datasets: {
      '7d': {
        kpis: [
          { label: 'Активні студенти', value: '1 240', trend: '+8% до минулого тижня', direction: 'up', tone: 'primary' },
          { label: 'Завершення курсів', value: '91%', trend: '+2,4% за тиждень', direction: 'up', tone: 'success' },
          { label: 'Очікують перевірки', value: '14', trend: 'на 5 менше ніж у Пн', direction: 'down', tone: 'warning' },
          { label: 'Середня відповідь', value: '1,8 год', trend: 'У межах 2 год', direction: 'neutral', tone: 'secondary' },
        ],
        categories: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
        lineSeries: [
          { name: 'Студенти', values: [310, 420, 390, 460, 480, 290, 260] },
          { name: 'Здані роботи', values: [120, 180, 175, 210, 230, 110, 95] },
        ],
        barCategories: ['Інформатика', 'Дані', 'Дизайн', 'Продукт'],
        barSeries: [{ name: 'Завершено', values: [148, 112, 94, 68] }],
        donutSlices: [
          { name: 'Активні', value: 24 },
          { name: 'Чернетки', value: 7 },
          { name: 'Архів', value: 5 },
        ],
      },
      '30d': {
        kpis: [
          { label: 'Активні студенти', value: '3 890', trend: '+12% до минулого місяця', direction: 'up', tone: 'primary' },
          { label: 'Завершення курсів', value: '88%', trend: '+1,6% за місяць', direction: 'up', tone: 'success' },
          { label: 'Очікують перевірки', value: '32', trend: 'на 9 менше', direction: 'down', tone: 'warning' },
          { label: 'Середня відповідь', value: '2,1 год', trend: 'Стабільно', direction: 'neutral', tone: 'secondary' },
        ],
        categories: ['Т1', 'Т2', 'Т3', 'Т4'],
        lineSeries: [
          { name: 'Студенти', values: [920, 1040, 1120, 1240] },
          { name: 'Здані роботи', values: [410, 470, 520, 580] },
        ],
        barCategories: ['Інформатика', 'Дані', 'Дизайн', 'Продукт'],
        barSeries: [{ name: 'Завершено', values: [540, 420, 360, 250] }],
        donutSlices: [
          { name: 'Активні', value: 28 },
          { name: 'Чернетки', value: 6 },
          { name: 'Архів', value: 8 },
        ],
      },
      '90d': {
        kpis: [
          { label: 'Активні студенти', value: '8 420', trend: '+19% до минулого семестру', direction: 'up', tone: 'primary' },
          { label: 'Завершення курсів', value: '86%', trend: '+3,1% за семестр', direction: 'up', tone: 'success' },
          { label: 'Очікують перевірки', value: '41', trend: 'За графіком', direction: 'neutral', tone: 'warning' },
          { label: 'Середня відповідь', value: '2,3 год', trend: '-18 хв до Q3', direction: 'down', tone: 'secondary' },
        ],
        categories: ['Жов', 'Лис', 'Гру'],
        lineSeries: [
          { name: 'Студенти', values: [2610, 2890, 3120] },
          { name: 'Здані роботи', values: [1180, 1340, 1490] },
        ],
        barCategories: ['Інформатика', 'Дані', 'Дизайн', 'Продукт'],
        barSeries: [{ name: 'Завершено', values: [1620, 1290, 1040, 740] }],
        donutSlices: [
          { name: 'Активні', value: 34 },
          { name: 'Чернетки', value: 5 },
          { name: 'Архів', value: 11 },
        ],
      },
    },
  },
}

export function getDashboardData(locale: Locale): DashboardScreenData {
  return dashboardData[locale]
}

/* ── 702: Chat Screen with Sources ──────────────────────── */

export interface ScreenChatSource {
  readonly title: string
  readonly url: string
}

export interface ScreenChatMessage {
  readonly id: string
  readonly author: string
  readonly side?: 'start' | 'end'
  readonly variant?: 'bubble' | 'plain'
  readonly time: string
  readonly text: string
  readonly status?: 'read' | 'failed'
  readonly statusText?: string
  readonly sources?: readonly ScreenChatSource[]
}

export interface ChatScreenData {
  readonly title: string
  readonly subtitle: string
  readonly userAuthor: string
  readonly assistantAuthor: string
  readonly listLabel: string
  readonly inputLabel: string
  readonly inputPlaceholder: string
  readonly sendAction: string
  readonly retryAction: string
  readonly clearAction: string
  readonly copyLabel: string
  readonly copiedLabel: string
  readonly prompts: readonly string[]
  readonly initialMessages: readonly ScreenChatMessage[]
  readonly replyFor: (question: string) => { readonly text: string; readonly sources: readonly ScreenChatSource[] }
  readonly emptyTitle: string
  readonly emptyDescription: string
}

const chatScreenData: Record<Locale, ChatScreenData> = {
  en: {
    title: 'Knowledge assistant',
    subtitle: 'Ask handbook questions and inspect linked sources for every answer.',
    userAuthor: 'You',
    assistantAuthor: 'Handbook assistant',
    listLabel: 'Handbook conversation',
    inputLabel: 'Ask a question',
    inputPlaceholder: 'Ask about exams, deadlines, or lab access…',
    sendAction: 'Send',
    retryAction: 'Retry',
    clearAction: 'New chat',
    copyLabel: 'Copy answer',
    copiedLabel: 'Copied',
    prompts: ['When is exam retake registration?', 'How do I book Studio 204?'],
    initialMessages: [
      { id: 'cm-1', author: 'You', side: 'end', time: '10:12', status: 'read', text: 'What is the policy for late lab submissions?' },
      {
        id: 'cm-2',
        author: 'Handbook assistant',
        variant: 'plain',
        time: '10:12',
        text: 'Students receive two 48-hour grace tokens per semester. Apply them in the course portal before the original deadline.',
        sources: [
          { title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' },
          { title: 'Spring lab guide', url: 'https://northstar.example/labs/spring-guide' },
        ],
      },
    ],
    replyFor: question => ({
      text: `Based on the Northstar Campus handbook for “${question}”, submit requests at least 3 business days ahead in the portal. Advisors respond within one working day.`,
      sources: [
        { title: 'Student handbook 2026', url: 'https://northstar.example/handbook/2026' },
        { title: 'Campus desk SLA', url: 'https://northstar.example/helpdesk/sla' },
      ],
    }),
    emptyTitle: 'Start a new conversation',
    emptyDescription: 'Pick a suggested prompt or ask any handbook question.',
  },
  uk: {
    title: 'Помічник бази знань',
    subtitle: 'Ставте запитання щодо правил кампусу та перевіряйте джерела кожної відповіді.',
    userAuthor: 'Ви',
    assistantAuthor: 'Помічник довідника',
    listLabel: 'Розмова з помічником',
    inputLabel: 'Поставити запитання',
    inputPlaceholder: 'Запитайте про іспити, дедлайни чи доступ до студії…',
    sendAction: 'Надіслати',
    retryAction: 'Повторити',
    clearAction: 'Новий чат',
    copyLabel: 'Копіювати відповідь',
    copiedLabel: 'Скопійовано',
    prompts: ['Коли запис на перескладання іспиту?', 'Як забронювати студію 204?'],
    initialMessages: [
      { id: 'cm-1', author: 'Ви', side: 'end', time: '10:12', status: 'read', text: 'Які правила для пізньої здачі лабораторних робіт?' },
      {
        id: 'cm-2',
        author: 'Помічник довідника',
        variant: 'plain',
        time: '10:12',
        text: 'Кожен студент має два 48-годинні резервні переноси на семестр. Активуйте перенесення в порталі курсу до основного дедлайну.',
        sources: [
          { title: 'Академічні правила §4.2', url: 'https://northstar.example/handbook/late-work' },
          { title: 'Путівник весняних практикумів', url: 'https://northstar.example/labs/spring-guide' },
        ],
      },
    ],
    replyFor: question => ({
      text: `За довідником Кампусу Нордстар щодо «${question}», подайте запит у порталі щонайменше за 3 робочі дні. Куратори відповідають протягом одного робочого дня.`,
      sources: [
        { title: 'Довідник студента 2026', url: 'https://northstar.example/handbook/2026' },
        { title: 'Регламент підтримки', url: 'https://northstar.example/helpdesk/sla' },
      ],
    }),
    emptyTitle: 'Почніть нову розмову',
    emptyDescription: 'Оберіть підказку нижче або поставте своє запитання.',
  },
}

export function getChatScreenData(locale: Locale): ChatScreenData {
  return chatScreenData[locale]
}

/* ── 703: File Manager ──────────────────────────────────── */

export interface ManagedFile {
  readonly id: string
  readonly folderId: string
  readonly name: string
  readonly kind: string
  readonly size: string
  readonly updated: string
  readonly owner: string
}

export interface FolderNode {
  readonly id: string
  readonly label: string
  readonly children?: readonly FolderNode[]
}

export interface FilesScreenData {
  readonly title: string
  readonly subtitle: string
  readonly treeLabel: string
  readonly searchLabel: string
  readonly searchPlaceholder: string
  readonly uploadLabel: string
  readonly uploadHint: string
  readonly addDemoFileAction: string
  readonly detailsHeading: string
  readonly fields: { readonly kind: string; readonly size: string; readonly updated: string; readonly owner: string }
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly uploadedFeedback: (name: string) => string
  readonly folders: readonly FolderNode[]
  readonly initialFiles: readonly ManagedFile[]
}

const filesData: Record<Locale, FilesScreenData> = {
  en: {
    title: 'Course file manager',
    subtitle: 'Browse folders, search files, inspect metadata, and stage local uploads.',
    treeLabel: 'Folders',
    searchLabel: 'Filter files',
    searchPlaceholder: 'Filter by filename…',
    uploadLabel: 'Add files to folder',
    uploadHint: 'Files stay in browser memory only — nothing is uploaded.',
    addDemoFileAction: 'Add sample PDF',
    detailsHeading: 'File details',
    fields: { kind: 'Type', size: 'Size', updated: 'Updated', owner: 'Owner' },
    emptyTitle: 'This folder is empty',
    emptyDescription: 'Add a file or choose another folder from the tree.',
    uploadedFeedback: name => `Added “${name}” to the current folder locally.`,
    folders: [
      {
        id: 'root',
        label: 'Spring 2026',
        children: [
          { id: 'syllabi', label: 'Syllabi' },
          { id: 'slides', label: 'Lecture slides' },
          { id: 'labs', label: 'Lab templates' },
        ],
      },
    ],
    initialFiles: [
      { id: 'f-1', folderId: 'syllabi', name: 'UX-112-syllabus.pdf', kind: 'PDF document', size: '420 KB', updated: '18 Dec 2026', owner: 'Iryna Savchenko' },
      { id: 'f-2', folderId: 'syllabi', name: 'CS-101-outline.md', kind: 'Markdown', size: '18 KB', updated: '17 Dec 2026', owner: 'Olena Marchenko' },
      { id: 'f-3', folderId: 'slides', name: 'week-01-accessibility.pdf', kind: 'PDF deck', size: '2.4 MB', updated: '19 Dec 2026', owner: 'Iryna Savchenko' },
      { id: 'f-4', folderId: 'labs', name: 'starter-checklist.csv', kind: 'CSV sheet', size: '12 KB', updated: '15 Dec 2026', owner: 'Bohdan Kovalchuk' },
    ],
  },
  uk: {
    title: 'Файловий менеджер курсів',
    subtitle: 'Переглядайте теки, фільтруйте файли, перевіряйте деталі й додавайте локальні файли.',
    treeLabel: 'Теки',
    searchLabel: 'Фільтр файлів',
    searchPlaceholder: 'Пошук за назвою файлу…',
    uploadLabel: 'Додати файли до теки',
    uploadHint: 'Файли лишаються лише в пам’яті браузера — нічого не передається на сервер.',
    addDemoFileAction: 'Додати зразок PDF',
    detailsHeading: 'Деталі файлу',
    fields: { kind: 'Тип', size: 'Розмір', updated: 'Оновлено', owner: 'Власник' },
    emptyTitle: 'Ця тека порожня',
    emptyDescription: 'Додайте файл або оберіть іншу теку в дереві.',
    uploadedFeedback: name => `Файл «${name}» локально додано до поточної теки.`,
    folders: [
      {
        id: 'root',
        label: 'Весна 2026',
        children: [
          { id: 'syllabi', label: 'Силабуси' },
          { id: 'slides', label: 'Слайди лекцій' },
          { id: 'labs', label: 'Шаблони лабораторних' },
        ],
      },
    ],
    initialFiles: [
      { id: 'f-1', folderId: 'syllabi', name: 'UX-112-syllabus.pdf', kind: 'Документ PDF', size: '420 КБ', updated: '18 груд 2026', owner: 'Ірина Савченко' },
      { id: 'f-2', folderId: 'syllabi', name: 'CS-101-outline.md', kind: 'Markdown', size: '18 КБ', updated: '17 груд 2026', owner: 'Олена Марченко' },
      { id: 'f-3', folderId: 'slides', name: 'week-01-accessibility.pdf', kind: 'Презентація PDF', size: '2,4 МБ', updated: '19 груд 2026', owner: 'Ірина Савченко' },
      { id: 'f-4', folderId: 'labs', name: 'starter-checklist.csv', kind: 'Таблиця CSV', size: '12 КБ', updated: '15 груд 2026', owner: 'Богдан Ковальчук' },
    ],
  },
}

export function getFilesData(locale: Locale): FilesScreenData {
  return filesData[locale]
}

export function filterFilesByFolderAndQuery(
  files: readonly ManagedFile[],
  folderId: string,
  query: string,
): readonly ManagedFile[] {
  const q = query.trim().toLocaleLowerCase()
  return files.filter(file => {
    if (folderId && folderId !== 'root' && file.folderId !== folderId) return false
    if (!q) return true
    return file.name.toLocaleLowerCase().includes(q) || file.owner.toLocaleLowerCase().includes(q)
  })
}

/* ── 704: Notification Settings ─────────────────────────── */

export type NotificationChannel = 'email' | 'inApp' | 'digest'

export interface NotificationPreferenceRow {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly email: boolean
  readonly inApp: boolean
  readonly digest: boolean
}

export interface NotificationsScreenData {
  readonly title: string
  readonly subtitle: string
  readonly channels: Record<NotificationChannel, string>
  readonly digestLabel: string
  readonly digestOptions: readonly { readonly value: string; readonly label: string }[]
  readonly muteAllLabel: string
  readonly saveAction: string
  readonly resetAction: string
  readonly savedFeedback: (enabledCount: number) => string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly initialRows: readonly NotificationPreferenceRow[]
}

const notificationsData: Record<Locale, NotificationsScreenData> = {
  en: {
    title: 'Notification settings',
    subtitle: 'Choose which events reach you by email, in-app alerts, or scheduled digest.',
    channels: { email: 'Email', inApp: 'In-app', digest: 'Digest' },
    digestLabel: 'Digest schedule',
    digestOptions: [
      { value: 'daily', label: 'Daily at 08:30' },
      { value: 'weekly', label: 'Weekly on Mondays' },
      { value: 'off', label: 'Off' },
    ],
    muteAllLabel: 'Pause all non-security notifications',
    saveAction: 'Save preferences',
    resetAction: 'Reset defaults',
    savedFeedback: count => `Saved ${count} enabled channel subscriptions locally.`,
    emptyTitle: 'No notification topics available',
    emptyDescription: 'Topics appear here once your workspace activates alerts.',
    initialRows: [
      { id: 'approvals', label: 'Approval requests', description: 'New items waiting for your review.', email: true, inApp: true, digest: false },
      { id: 'comments', label: 'Mentions & comments', description: 'Replies on courses and notes you follow.', email: false, inApp: true, digest: true },
      { id: 'deadlines', label: 'Grading deadlines', description: 'Reminders 24 hours before term cutoffs.', email: true, inApp: true, digest: true },
      { id: 'security', label: 'Security sign-ins', description: 'New browser logins and role changes.', email: true, inApp: true, digest: false },
    ],
  },
  uk: {
    title: 'Налаштування сповіщень',
    subtitle: 'Оберіть, які події надходять на пошту, у застосунок або в періодичний дайджест.',
    channels: { email: 'Пошта', inApp: 'У системі', digest: 'Дайджест' },
    digestLabel: 'Розклад дайджесту',
    digestOptions: [
      { value: 'daily', label: 'Щодня о 08:30' },
      { value: 'weekly', label: 'Щотижня в понеділок' },
      { value: 'off', label: 'Вимкнено' },
    ],
    muteAllLabel: 'Призупинити всі сповіщення, крім безпеки',
    saveAction: 'Зберегти налаштування',
    resetAction: 'Скинути типові',
    savedFeedback: count => `Локально збережено активних підписок: ${count}.`,
    emptyTitle: 'Теми сповіщень недоступні',
    emptyDescription: 'Теми з’являться після активації сповіщень у просторі.',
    initialRows: [
      { id: 'approvals', label: 'Запити на погодження', description: 'Нові запити, що очікують вашого рішення.', email: true, inApp: true, digest: false },
      { id: 'comments', label: 'Згадки та коментарі', description: 'Відповіді в курсах і нотатках, за якими ви стежите.', email: false, inApp: true, digest: true },
      { id: 'deadlines', label: 'Дедлайни перевірки', description: 'Нагадування за 24 години до завершення етапу.', email: true, inApp: true, digest: true },
      { id: 'security', label: 'Події безпеки', description: 'Входи з нових браузерів та зміни ролей.', email: true, inApp: true, digest: false },
    ],
  },
}

export function getNotificationsData(locale: Locale): NotificationsScreenData {
  return notificationsData[locale]
}

export function toggleNotificationCell(
  rows: readonly NotificationPreferenceRow[],
  rowId: string,
  channel: NotificationChannel,
  nextValue: boolean,
): readonly NotificationPreferenceRow[] {
  return rows.map(row => (row.id === rowId ? { ...row, [channel]: nextValue } : row))
}

export function countEnabledNotifications(rows: readonly NotificationPreferenceRow[], muteAll: boolean): number {
  let count = 0
  for (const row of rows) {
    if (muteAll && row.id !== 'security') continue
    if (row.email) count++
    if (row.inApp) count++
    if (row.digest) count++
  }
  return count
}

/* ── 705: Audit Log ─────────────────────────────────────── */

export interface AuditEvent {
  readonly id: string
  readonly timestamp: string
  readonly actor: string
  readonly action: string
  readonly resource: string
  readonly severity: AuditSeverity
  readonly ip: string
}

export interface AuditLogScreenData {
  readonly title: string
  readonly subtitle: string
  readonly searchLabel: string
  readonly searchPlaceholder: string
  readonly severityLabel: string
  readonly allOption: string
  readonly severities: Record<AuditSeverity, string>
  readonly columns: { readonly time: string; readonly actor: string; readonly action: string; readonly severity: string }
  readonly detailsHeading: string
  readonly resourceLabel: string
  readonly ipLabel: string
  readonly copyCsvLabel: string
  readonly copyJsonLabel: string
  readonly copiedLabel: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly initialEvents: readonly AuditEvent[]
}

const auditData: Record<Locale, AuditLogScreenData> = {
  en: {
    title: 'Audit log',
    subtitle: 'Filter security events, inspect request details, and copy CSV or JSON exports.',
    searchLabel: 'Search audit events',
    searchPlaceholder: 'Search actor, action, or resource…',
    severityLabel: 'Severity',
    allOption: 'All severities',
    severities: { info: 'Info', warning: 'Warning', danger: 'Critical' },
    columns: { time: 'Time', actor: 'Actor', action: 'Event', severity: 'Severity' },
    detailsHeading: 'Selected event',
    resourceLabel: 'Resource',
    ipLabel: 'Source address',
    copyCsvLabel: 'Copy CSV',
    copyJsonLabel: 'Copy JSON',
    copiedLabel: 'Copied',
    emptyTitle: 'No audit events recorded',
    emptyDescription: 'Security and administrative actions will appear here.',
    initialEvents: [
      { id: 'au-1', timestamp: '2026-12-25 14:22 UTC', actor: 'Olena Marchenko', action: 'Updated editor 2FA policy', resource: 'workspace/security', severity: 'warning', ip: '198.51.100.14' },
      { id: 'au-2', timestamp: '2026-12-25 13:05 UTC', actor: 'Taras Hrytsenko', action: 'Approved equipment budget', resource: 'approvals/ap-1', severity: 'info', ip: '198.51.100.28' },
      { id: 'au-3', timestamp: '2026-12-25 11:48 UTC', actor: 'System guard', action: 'Blocked 5 failed sign-in attempts', resource: 'auth/demo-account', severity: 'danger', ip: '203.0.113.77' },
      { id: 'au-4', timestamp: '2026-12-24 19:10 UTC', actor: 'Iryna Savchenko', action: 'Published syllabus revision', resource: 'courses/UX-112', severity: 'info', ip: '198.51.100.41' },
    ],
  },
  uk: {
    title: 'Журнал аудиту',
    subtitle: 'Фільтруйте події безпеки, переглядайте деталі та копіюйте експорт у CSV або JSON.',
    searchLabel: 'Пошук подій аудиту',
    searchPlaceholder: 'Учасник, подія або ресурс…',
    severityLabel: 'Рівень',
    allOption: 'Усі рівні',
    severities: { info: 'Інформація', warning: 'Попередження', danger: 'Критично' },
    columns: { time: 'Час', actor: 'Учасник', action: 'Подія', severity: 'Рівень' },
    detailsHeading: 'Обрана подія',
    resourceLabel: 'Ресурс',
    ipLabel: 'Адреса джерела',
    copyCsvLabel: 'Копіювати CSV',
    copyJsonLabel: 'Копіювати JSON',
    copiedLabel: 'Скопійовано',
    emptyTitle: 'Подій аудиту немає',
    emptyDescription: 'Тут з’являтимуться адміністративні дії та події безпеки.',
    initialEvents: [
      { id: 'au-1', timestamp: '2026-12-25 14:22 UTC', actor: 'Олена Марченко', action: 'Оновлено політику 2FA для редакторів', resource: 'workspace/security', severity: 'warning', ip: '198.51.100.14' },
      { id: 'au-2', timestamp: '2026-12-25 13:05 UTC', actor: 'Тарас Гриценко', action: 'Погоджено бюджет обладнання', resource: 'approvals/ap-1', severity: 'info', ip: '198.51.100.28' },
      { id: 'au-3', timestamp: '2026-12-25 11:48 UTC', actor: 'Системний захист', action: 'Заблоковано 5 невдалих спроб входу', resource: 'auth/demo-account', severity: 'danger', ip: '203.0.113.77' },
      { id: 'au-4', timestamp: '2026-12-24 19:10 UTC', actor: 'Ірина Савченко', action: 'Опубліковано нову версію силабусу', resource: 'courses/UX-112', severity: 'info', ip: '198.51.100.41' },
    ],
  },
}

export function getAuditLogData(locale: Locale): AuditLogScreenData {
  return auditData[locale]
}

export function filterAuditEvents(
  events: readonly AuditEvent[],
  query: string,
  severity: string,
): readonly AuditEvent[] {
  const q = query.trim().toLocaleLowerCase()
  return events.filter(event => {
    if (severity && severity !== 'all' && event.severity !== severity) return false
    if (!q) return true
    return (
      event.actor.toLocaleLowerCase().includes(q)
      || event.action.toLocaleLowerCase().includes(q)
      || event.resource.toLocaleLowerCase().includes(q)
    )
  })
}

function escapeCsvCell(raw: string): string {
  // Neutralize spreadsheet formula prefixes and quote RFC 4180 values safely.
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function serializeAuditCsv(events: readonly AuditEvent[]): string {
  const header = 'id,timestamp,actor,action,resource,severity,ip'
  const lines = events.map(event =>
    [event.id, event.timestamp, event.actor, event.action, event.resource, event.severity, event.ip]
      .map(escapeCsvCell)
      .join(','),
  )
  return [header, ...lines].join('\n')
}

/* ── 706: Printable Report ──────────────────────────────── */

export interface ReportRow {
  readonly department: string
  readonly courses: number
  readonly learners: number
  readonly completion: string
}

export interface ReportScreenData {
  readonly title: string
  readonly subtitle: string
  readonly periodLabel: string
  readonly periods: Record<ReportPeriod, string>
  readonly printAction: string
  readonly printFeedback: string
  readonly preparedByLabel: string
  readonly preparedByValue: string
  readonly chartTitle: string
  readonly tableHeading: string
  readonly columns: { readonly department: string; readonly courses: string; readonly learners: string; readonly completion: string }
  readonly totalsLabel: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly byPeriod: Record<ReportPeriod, {
    readonly kpis: readonly { readonly label: string; readonly value: string }[]
    readonly rows: readonly ReportRow[]
  }>
}

const reportData: Record<Locale, ReportScreenData> = {
  en: {
    title: 'Quarterly teaching report',
    subtitle: 'Formatted for screen reading and clean A4 / Letter printing without navigation chrome.',
    periodLabel: 'Quarter',
    periods: { q1: 'Q1 2026', q2: 'Q2 2026', q3: 'Q3 2026' },
    printAction: 'Print report',
    printFeedback: 'Opened browser print dialog for this report.',
    preparedByLabel: 'Prepared by',
    preparedByValue: 'Northstar Campus Quality Office · Fictional sample report',
    chartTitle: 'Learners by department',
    tableHeading: 'Department breakdown',
    columns: { department: 'Department', courses: 'Courses', learners: 'Learners', completion: 'Completion' },
    totalsLabel: 'Total',
    emptyTitle: 'No report figures for this quarter',
    emptyDescription: 'Choose another quarter or load sample report figures.',
    byPeriod: {
      q1: {
        kpis: [
          { label: 'Total courses', value: '24' },
          { label: 'Enrolled learners', value: '1,420' },
          { label: 'Average completion', value: '89%' },
        ],
        rows: [
          { department: 'Computing', courses: 9, learners: 540, completion: '91%' },
          { department: 'Data Science', courses: 6, learners: 380, completion: '88%' },
          { department: 'Design', courses: 5, learners: 310, completion: '92%' },
          { department: 'Product', courses: 4, learners: 190, completion: '84%' },
        ],
      },
      q2: {
        kpis: [
          { label: 'Total courses', value: '27' },
          { label: 'Enrolled learners', value: '1,610' },
          { label: 'Average completion', value: '91%' },
        ],
        rows: [
          { department: 'Computing', courses: 10, learners: 610, completion: '92%' },
          { department: 'Data Science', courses: 7, learners: 430, completion: '90%' },
          { department: 'Design', courses: 6, learners: 350, completion: '93%' },
          { department: 'Product', courses: 4, learners: 220, completion: '88%' },
        ],
      },
      q3: {
        kpis: [
          { label: 'Total courses', value: '30' },
          { label: 'Enrolled learners', value: '1,840' },
          { label: 'Average completion', value: '92%' },
        ],
        rows: [
          { department: 'Computing', courses: 11, learners: 710, completion: '94%' },
          { department: 'Data Science', courses: 8, learners: 490, completion: '91%' },
          { department: 'Design', courses: 6, learners: 390, completion: '93%' },
          { department: 'Product', courses: 5, learners: 250, completion: '89%' },
        ],
      },
    },
  },
  uk: {
    title: 'Квартальний навчальний звіт',
    subtitle: 'Оформлений для читання з екрана й охайного друку на аркуші A4 без зайвих елементів.',
    periodLabel: 'Квартал',
    periods: { q1: 'I кв. 2026', q2: 'II кв. 2026', q3: 'III кв. 2026' },
    printAction: 'Друкувати звіт',
    printFeedback: 'Відкрито діалог друку браузера для цього звіту.',
    preparedByLabel: 'Підготовлено',
    preparedByValue: 'Офіс якості Кампусу Нордстар · Вигаданий демонстраційний звіт',
    chartTitle: 'Студенти за кафедрами',
    tableHeading: 'Розподіл за кафедрами',
    columns: { department: 'Кафедра', courses: 'Курсів', learners: 'Студентів', completion: 'Завершення' },
    totalsLabel: 'Разом',
    emptyTitle: 'Дані звіту за цей квартал відсутні',
    emptyDescription: 'Оберіть інший квартал або завантажте демонстраційні показники.',
    byPeriod: {
      q1: {
        kpis: [
          { label: 'Усього курсів', value: '24' },
          { label: 'Записаних студентів', value: '1 420' },
          { label: 'Середнє завершення', value: '89%' },
        ],
        rows: [
          { department: 'Інформатика', courses: 9, learners: 540, completion: '91%' },
          { department: 'Наука про дані', courses: 6, learners: 380, completion: '88%' },
          { department: 'Дизайн', courses: 5, learners: 310, completion: '92%' },
          { department: 'Продукт', courses: 4, learners: 190, completion: '84%' },
        ],
      },
      q2: {
        kpis: [
          { label: 'Усього курсів', value: '27' },
          { label: 'Записаних студентів', value: '1 610' },
          { label: 'Середнє завершення', value: '91%' },
        ],
        rows: [
          { department: 'Інформатика', courses: 10, learners: 610, completion: '92%' },
          { department: 'Наука про дані', courses: 7, learners: 430, completion: '90%' },
          { department: 'Дизайн', courses: 6, learners: 350, completion: '93%' },
          { department: 'Продукт', courses: 4, learners: 220, completion: '88%' },
        ],
      },
      q3: {
        kpis: [
          { label: 'Усього курсів', value: '30' },
          { label: 'Записаних студентів', value: '1 840' },
          { label: 'Середнє завершення', value: '92%' },
        ],
        rows: [
          { department: 'Інформатика', courses: 11, learners: 710, completion: '94%' },
          { department: 'Наука про дані', courses: 8, learners: 490, completion: '91%' },
          { department: 'Дизайн', courses: 6, learners: 390, completion: '93%' },
          { department: 'Продукт', courses: 5, learners: 250, completion: '89%' },
        ],
      },
    },
  },
}

export function getReportData(locale: Locale): ReportScreenData {
  return reportData[locale]
}

export function computeReportTotals(rows: readonly ReportRow[]): { courses: number; learners: number } {
  return rows.reduce(
    (acc, row) => ({ courses: acc.courses + row.courses, learners: acc.learners + row.learners }),
    { courses: 0, learners: 0 },
  )
}

/* ── 707: First-Steps Onboarding Checklist ──────────────── */

export interface OnboardingStep {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly actionLabel: string
  readonly estimated: string
  readonly done: boolean
  readonly skipped: boolean
}

export interface OnboardingScreenData {
  readonly title: string
  readonly subtitle: string
  readonly progressLabel: (done: number, total: number) => string
  readonly skipAction: string
  readonly undoSkipAction: string
  readonly resetAction: string
  readonly doneBadge: string
  readonly skippedBadge: string
  readonly completeTitle: string
  readonly completeDescription: string
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly initialSteps: readonly OnboardingStep[]
}

const onboardingData: Record<Locale, OnboardingScreenData> = {
  en: {
    title: 'Welcome to Northstar Campus',
    subtitle: 'Finish these four short steps to get your workspace ready for the semester.',
    progressLabel: (done, total) => `${done} of ${total} steps completed`,
    skipAction: 'Skip',
    undoSkipAction: 'Restore',
    resetAction: 'Reset checklist',
    doneBadge: 'Done',
    skippedBadge: 'Skipped',
    completeTitle: 'All setup steps are complete',
    completeDescription: 'Your workspace is ready. You can still revisit or reset any step anytime.',
    emptyTitle: 'Checklist hidden',
    emptyDescription: 'Restore the starter checklist to review recommended setup tasks.',
    initialSteps: [
      { id: 'ob-1', title: 'Confirm workspace profile', description: 'Verify display name, time zone, and support contact.', actionLabel: 'Mark profile checked', estimated: '1 min', done: true, skipped: false },
      { id: 'ob-2', title: 'Invite your teaching team', description: 'Add at least one editor or reviewer to share grading.', actionLabel: 'Simulate team invite', estimated: '2 min', done: false, skipped: false },
      { id: 'ob-3', title: 'Publish your first course', description: 'Review syllabus dates and open registration.', actionLabel: 'Publish sample course', estimated: '3 min', done: false, skipped: false },
      { id: 'ob-4', title: 'Turn on deadline alerts', description: 'Choose email or in-app reminders for grading cutoffs.', actionLabel: 'Enable reminders', estimated: '1 min', done: false, skipped: false },
    ],
  },
  uk: {
    title: 'Вітаємо в Кампусі Нордстар',
    subtitle: 'Виконайте ці чотири короткі кроки, щоб підготувати простір до семестру.',
    progressLabel: (done, total) => `Виконано ${done} із ${total} кроків`,
    skipAction: 'Пропустити',
    undoSkipAction: 'Повернути',
    resetAction: 'Скинути чекліст',
    doneBadge: 'Готово',
    skippedBadge: 'Пропущено',
    completeTitle: 'Усі кроки налаштування завершено',
    completeDescription: 'Ваш простір готовий до роботи. Ви завжди можете повернутися до будь-якого кроку.',
    emptyTitle: 'Чекліст приховано',
    emptyDescription: 'Відновіть стартовий чекліст, щоб переглянути рекомендовані дії.',
    initialSteps: [
      { id: 'ob-1', title: 'Підтвердьте профіль простору', description: 'Перевірте назву, часовий пояс і пошту підтримки.', actionLabel: 'Позначити перевіреним', estimated: '1 хв', done: true, skipped: false },
      { id: 'ob-2', title: 'Запросіть команду викладачів', description: 'Додайте щонайменше одного редактора або рецензента.', actionLabel: 'Імітувати запрошення', estimated: '2 хв', done: false, skipped: false },
      { id: 'ob-3', title: 'Опублікуйте перший курс', description: 'Перевірте дати силабусу й відкрийте запис.', actionLabel: 'Опублікувати зразок курсу', estimated: '3 хв', done: false, skipped: false },
      { id: 'ob-4', title: 'Увімкніть нагадування про дедлайни', description: 'Оберіть сповіщення на пошту або в системі.', actionLabel: 'Увімкнути нагадування', estimated: '1 хв', done: false, skipped: false },
    ],
  },
}

export function getOnboardingData(locale: Locale): OnboardingScreenData {
  return onboardingData[locale]
}

export function computeOnboardingProgress(steps: readonly OnboardingStep[]): {
  doneCount: number
  totalCount: number
  percent: number
  allResolved: boolean
} {
  const totalCount = steps.length
  const doneCount = steps.filter(step => step.done).length
  const resolvedCount = steps.filter(step => step.done || step.skipped).length
  const percent = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)
  return { doneCount, totalCount, percent, allResolved: totalCount > 0 && resolvedCount === totalCount }
}
