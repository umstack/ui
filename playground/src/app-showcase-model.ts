export type MockupKind =
  | 'toolbar'
  | 'form'
  | 'table'
  | 'chart'
  | 'overlay'
  | 'navigation'
  | 'feedback'

export interface BilingualText {
  readonly en: string
  readonly uk: string
}

/** A drawn screen of an application that does not exist. Pictures of real applications live in `app-pictures.ts`. */
export interface ExampleScreen {
  readonly slug: string
  readonly appName: BilingualText
  readonly screenTitle: BilingualText
  readonly caption: BilingualText
  readonly mockupKind: MockupKind
}

const portal: BilingualText = { en: 'Student portal', uk: 'Портал студента' }
const planner: BilingualText = { en: 'Course planner', uk: 'Планувальник курсів' }
const analytics: BilingualText = { en: 'Faculty statistics', uk: 'Статистика факультету' }

export const exampleScreens: readonly ExampleScreen[] = [
  {
    slug: 'button',
    appName: planner,
    screenTitle: { en: 'Course editor action bar', uk: 'Панель дій редактора курсу' },
    caption: {
      en: 'Primary “Publish syllabus” button paired with secondary “Save draft” and “Preview” actions.',
      uk: 'Головна кнопка «Опублікувати силабус» поруч із «Зберегти чернетку» та «Переглянути».',
    },
    mockupKind: 'toolbar',
  },
  {
    slug: 'form',
    appName: portal,
    screenTitle: { en: 'Course enrollment form', uk: 'Форма запису на курс' },
    caption: {
      en: 'A form with Input, Select and Checkbox that names each mistake next to its field.',
      uk: 'Форма з Input, Select і Checkbox, яка показує кожну помилку біля її поля.',
    },
    mockupKind: 'form',
  },
  {
    slug: 'input',
    appName: planner,
    screenTitle: { en: 'Course details', uk: 'Дані курсу' },
    caption: {
      en: 'Text fields with labels, short hints and error messages.',
      uk: 'Текстові поля з підписами, короткими підказками та повідомленнями про помилки.',
    },
    mockupKind: 'form',
  },
  {
    slug: 'select',
    appName: portal,
    screenTitle: { en: 'Department & term selectors', uk: 'Вибір кафедри та семестру' },
    caption: {
      en: 'Select filters next to the search field above a list of courses.',
      uk: 'Фільтри Select поруч із пошуком над списком курсів.',
    },
    mockupKind: 'form',
  },
  {
    slug: 'table',
    appName: portal,
    screenTitle: { en: 'Students and grades', uk: 'Відомість курсу' },
    caption: {
      en: 'A table with sortable columns, a status in each row and row actions.',
      uk: 'Таблиця зі стовпцями, які можна сортувати, статусом і діями в кожному рядку.',
    },
    mockupKind: 'table',
  },
  {
    slug: 'modal',
    appName: planner,
    screenTitle: { en: 'Editing a module', uk: 'Редагування модуля' },
    caption: {
      en: 'A dialog above the dimmed page, with Save and Cancel.',
      uk: 'Діалог над затемненою сторінкою з кнопками «Зберегти» й «Скасувати».',
    },
    mockupKind: 'overlay',
  },
  {
    slug: 'drawer',
    appName: portal,
    screenTitle: { en: 'Filters in a side panel', uk: 'Фільтри в бічній панелі' },
    caption: {
      en: 'A side panel with filters by term, format and credits. The list stays in view.',
      uk: 'Бічна панель із фільтрами за семестром, форматом і кредитами. Список лишається на екрані.',
    },
    mockupKind: 'overlay',
  },
  {
    slug: 'tabs',
    appName: portal,
    screenTitle: { en: 'Parts of a course page', uk: 'Розділи сторінки курсу' },
    caption: {
      en: 'Overview, Syllabus, Students, and Grades tabs below the course header.',
      uk: 'Вкладки «Огляд», «Силабус», «Студенти» та «Оцінки» під заголовком курсу.',
    },
    mockupKind: 'navigation',
  },
  {
    slug: 'command-palette',
    appName: planner,
    screenTitle: { en: 'Quick jump (Cmd+K)', uk: 'Швидкий перехід (Cmd+K)' },
    caption: {
      en: 'One search for courses, rooms and settings, opened from the keyboard.',
      uk: 'Єдиний пошук курсів, аудиторій і налаштувань, який відкривається з клавіатури.',
    },
    mockupKind: 'overlay',
  },
  {
    slug: 'line-chart',
    appName: analytics,
    screenTitle: { en: 'Attendance by week', uk: 'Відвідуваність за тижнями' },
    caption: {
      en: 'A line for the weeks of a term, below cards with the main numbers.',
      uk: 'Лінія за тижнями семестру під картками з головними показниками.',
    },
    mockupKind: 'chart',
  },
  {
    slug: 'bar-chart',
    appName: analytics,
    screenTitle: { en: 'Students by department', uk: 'Записані студенти за кафедрами' },
    caption: {
      en: 'Bars that compare the autumn and spring terms.',
      uk: 'Стовпчики, які порівнюють осінній і весняний семестри.',
    },
    mockupKind: 'chart',
  },
  {
    slug: 'kanban',
    appName: planner,
    screenTitle: { en: 'Syllabus approval board', uk: 'Дошка погодження силабусів' },
    caption: {
      en: 'Columns “Draft”, “In review” and “Approved”. Cards also move from a menu.',
      uk: 'Колонки «Чернетка», «На перевірці» й «Погоджено». Картки можна переміщувати й через меню.',
    },
    mockupKind: 'table',
  },
  {
    slug: 'date-picker',
    appName: portal,
    screenTitle: { en: 'Exam date scheduling', uk: 'Призначення дати іспиту' },
    caption: {
      en: 'An open DatePicker in a schedule form. Dates that cannot be chosen are dimmed.',
      uk: 'Відкритий DatePicker у формі розкладу. Недоступні дати затемнено.',
    },
    mockupKind: 'form',
  },
  {
    slug: 'toast',
    appName: planner,
    screenTitle: { en: 'Message after saving', uk: 'Повідомлення після збереження' },
    caption: {
      en: 'A short message in the corner with an “Undo” button. It does not interrupt the work.',
      uk: 'Коротке повідомлення в кутку з кнопкою «Скасувати», яке не заважає працювати.',
    },
    mockupKind: 'feedback',
  },
  {
    slug: 'sidebar-nav',
    appName: portal,
    screenTitle: { en: 'Main menu of the application', uk: 'Головне меню застосунку' },
    caption: {
      en: 'Links in groups at the side of the page, with the open page marked.',
      uk: 'Посилання в групах збоку сторінки; відкриту сторінку позначено.',
    },
    mockupKind: 'navigation',
  },
]
