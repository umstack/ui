import type {
  ConnectionQuality,
  DictationSnapshot,
  FullscreenSnapshot,
  ScrollPositionSnapshot,
  ShareStatus,
  SpeechSynthesisSnapshot,
  TableUrlState,
} from '@umstack/core'
import { getLocale } from './i18n'

const en = {
  lang: 'en-US',
  form: 'Lesson form',
  title: 'Lesson title',
  code: 'Room door code (never saved)',
  offer: (title: string) => `We kept a draft you did not save: “${title}”.`,
  restore: 'Restore',
  discard: 'Delete it',
  refuse: 'Let the server refuse',
  save: 'Save',
  saving: 'Saving…',
  cancel: 'Cancel saving',
  leave: 'Open another page',
  leaveQuestion: 'The lesson is not saved. Leave anyway?',
  left: 'You moved to another page.',
  dirty: 'There is unsaved text.',
  clean: 'Everything is saved.',
  refused: 'The server refused. Your text is still here.',
  notes: 'Notes',
  undo: (count: number) => `Undo (${count})`,
  redo: (count: number) => `Redo (${count})`,
  table: 'Sorting, filter and page in the address',
  name: 'Lesson',
  minutes: 'Minutes',
  kind: 'Kind',
  all: 'All',
  lecture: 'Lectures',
  lab: 'Labs',
  previous: 'Previous page',
  next: 'Next page',
  page: (page: number, total: number) => `Page ${page} of ${total}`,
  around: 'Connection, tab, activity and time',
  network: {
    good: 'The connection is good.',
    slow: 'The connection is slow.',
    offline: 'There is no connection.',
    unknown: 'This browser does not tell the connection speed.',
  } satisfies Record<ConnectionQuality, string>,
  tab: { visible: 'This tab is open.', hidden: 'This tab is in the background.' },
  active: 'You are active.',
  idle: 'No activity for 5 seconds.',
  start: 'Start 10 seconds',
  pause: 'Pause',
  resume: 'Continue',
  seconds: (ms: number) => `${Math.ceil(ms / 1000)} s left`,
  tabs: (count: number) => `Clicks in all tabs: ${count}`,
  scroll: 'Scrolling',
  scrollStart: 'Scroll down to the finish line.',
  finish: 'Finish line',
  seen: 'The finish line is on screen.',
  notSeen: 'The finish line is not on screen.',
  direction: { up: 'up', down: 'down', none: 'not moving yet' },
  scrolled: (y: number, direction: string, calls: number) => `${Math.round(y)} px, ${direction}, ${calls} updates`,
  device: 'Full screen, sharing, printing and picture preview',
  receipt: 'Receipt No. 42: course fee paid',
  fullscreenOn: 'Show full screen',
  fullscreenOff: 'Leave full screen',
  fullscreenMissing: 'Full screen is not supported here.',
  share: 'Share the page',
  shareStatus: {
    idle: '',
    sharing: 'The share menu is open.',
    shared: 'Shared.',
    copied: 'The link is copied.',
    cancelled: 'Sharing was cancelled.',
    error: 'Could not share the link. Copy it instead.',
  } satisfies Record<ShareStatus, string>,
  print: 'Print only the receipt',
  picture: 'Choose a picture',
  pictureAlt: 'Preview of the chosen picture',
  sound: 'Reading aloud and dictation',
  sample: 'Welcome to the lesson.',
  speak: 'Read aloud',
  stop: 'Stop',
  speechMissing: 'This browser cannot read text aloud.',
  voiceMissing: 'There is no English voice on this device.',
  voice: (name: string) => `Voice: ${name}`,
  soundLeaves: 'The browser sends the sound to a server of its maker to turn it into text.',
  soundStays: 'The sound stays on this device.',
  agree: 'I agree',
  dictate: 'Start dictation',
  listening: 'Listening…',
  dictationMissing: 'This browser has no dictation.',
  dictationAsk: 'Agree first, then start again.',
  dictationError: 'Dictation did not work. Check the microphone and try again.',
}

const uk: typeof en = {
  lang: 'uk-UA',
  form: 'Форма заняття',
  title: 'Назва заняття',
  code: 'Код дверей аудиторії (не зберігається)',
  offer: title => `Збереглася чернетка: «${title}».`,
  restore: 'Відновити',
  discard: 'Видалити',
  refuse: 'Нехай сервер відмовить',
  save: 'Зберегти',
  saving: 'Зберігаємо…',
  cancel: 'Не зберігати',
  leave: 'Відкрити іншу сторінку',
  leaveQuestion: 'Заняття не збережено. Усе одно вийти?',
  left: 'Ви перейшли на іншу сторінку.',
  dirty: 'Є незбережений текст.',
  clean: 'Усе збережено.',
  refused: 'Сервер відмовив. Ваш текст залишився у формі.',
  notes: 'Нотатки',
  undo: count => `Скасувати (${count})`,
  redo: count => `Повторити (${count})`,
  table: 'Сортування, фільтр і сторінка в адресі',
  name: 'Заняття',
  minutes: 'Хвилини',
  kind: 'Вид',
  all: 'Усі',
  lecture: 'Лекції',
  lab: 'Лабораторні',
  previous: 'Попередня сторінка',
  next: 'Наступна сторінка',
  page: (page, total) => `Сторінка ${page} з ${total}`,
  around: 'З’єднання, вкладка, активність і час',
  network: {
    good: 'З’єднання добре.',
    slow: 'З’єднання повільне.',
    offline: 'Немає з’єднання.',
    unknown: 'Цей браузер не повідомляє швидкість з’єднання.',
  },
  tab: { visible: 'Ця вкладка відкрита.', hidden: 'Ця вкладка у фоні.' },
  active: 'Ви активні.',
  idle: 'Жодних дій уже 5 секунд.',
  start: 'Відлік 10 секунд',
  pause: 'Пауза',
  resume: 'Продовжити',
  seconds: ms => `Залишилося ${Math.ceil(ms / 1000)} с`,
  tabs: count => `Натискань у всіх вкладках: ${count}`,
  scroll: 'Прокручування',
  scrollStart: 'Прокрутіть до фінішу.',
  finish: 'Фініш',
  seen: 'Фініш видно на екрані.',
  notSeen: 'Фінішу не видно на екрані.',
  direction: { up: 'вгору', down: 'вниз', none: 'ще без руху' },
  scrolled: (y, direction, calls) => `${Math.round(y)} px, ${direction}, оновлень: ${calls}`,
  device: 'Повний екран, поширення, друк і перегляд зображення',
  receipt: 'Квитанція № 42: курс оплачено',
  fullscreenOn: 'На весь екран',
  fullscreenOff: 'Вийти з повного екрана',
  fullscreenMissing: 'Повний екран тут не підтримується.',
  share: 'Поділитися сторінкою',
  shareStatus: {
    idle: '',
    sharing: 'Меню поширення відкрите.',
    shared: 'Надіслано.',
    copied: 'Посилання скопійовано.',
    cancelled: 'Поширення скасовано.',
    error: 'Не вдалося поділитися посиланням. Скопіюйте його.',
  },
  print: 'Надрукувати лише квитанцію',
  picture: 'Вибрати зображення',
  pictureAlt: 'Попередній перегляд вибраного зображення',
  sound: 'Читання вголос і диктування',
  sample: 'Вітаємо на занятті.',
  speak: 'Прочитати вголос',
  stop: 'Зупинити',
  speechMissing: 'Цей браузер не вміє читати вголос.',
  voiceMissing: 'На цьому пристрої немає українського голосу.',
  voice: name => `Голос: ${name}`,
  soundLeaves: 'Браузер надсилає звук на сервер свого виробника, щоб перетворити його на текст.',
  soundStays: 'Звук залишається на цьому пристрої.',
  agree: 'Погоджуюся',
  dictate: 'Почати диктування',
  listening: 'Слухаємо…',
  dictationMissing: 'У цьому браузері немає диктування.',
  dictationAsk: 'Спершу погодьтеся, а тоді почніть знову.',
  dictationError: 'Диктування не спрацювало. Перевірте мікрофон і спробуйте ще раз.',
}

export type StateHooksTexts = typeof en

export function stateHooksTexts(): StateHooksTexts {
  return getLocale() === 'uk' ? uk : en
}

export interface LessonDraft extends Record<string, unknown> {
  title: string
}

interface Lesson {
  readonly name: string
  readonly minutes: number
  readonly kind: 'lecture' | 'lab'
}

const lessons: readonly Lesson[] = [
  { name: 'Algebra', minutes: 80, kind: 'lecture' },
  { name: 'Biology', minutes: 60, kind: 'lab' },
  { name: 'Chemistry', minutes: 90, kind: 'lab' },
  { name: 'Drawing', minutes: 45, kind: 'lecture' },
  { name: 'English', minutes: 70, kind: 'lecture' },
]
const lessonNamesUk: Record<string, string> = {
  Algebra: 'Алгебра', Biology: 'Біологія', Chemistry: 'Хімія', Drawing: 'Креслення', English: 'Англійська мова',
}

const LESSONS_PER_PAGE = 2

/** Own parameter names, so the demo does not mix with other table state in the same address. */
export const lessonTable = {
  sortableColumns: ['name', 'minutes'],
  filterKeys: ['kind'],
  validateFilter: (_key: string, value: string) => value === 'lecture' || value === 'lab',
  maxPage: Math.ceil(lessons.length / LESSONS_PER_PAGE),
  paramNames: { sort: 'lesson_sort', dir: 'lesson_dir', page: 'lesson_page', pageSize: 'lesson_size', filterPrefix: 'lesson_filter_' },
}

export function lessonPage(state: TableUrlState): { rows: readonly Lesson[]; page: number; pages: number } {
  const locale = getLocale()
  const rows = lessons
    .filter(lesson => !state.filters.kind || lesson.kind === state.filters.kind)
    .map(lesson => locale === 'uk' ? { ...lesson, name: lessonNamesUk[lesson.name]! } : lesson)
  if (state.sort) {
    const sign = state.sort.direction === 'asc' ? 1 : -1
    const byName = state.sort.column === 'name'
    rows.sort((a, b) => sign * (byName ? a.name.localeCompare(b.name, locale) : a.minutes - b.minutes))
  }
  const pages = Math.max(1, Math.ceil(rows.length / LESSONS_PER_PAGE))
  const page = Math.min(state.page, pages)
  return { rows: rows.slice((page - 1) * LESSONS_PER_PAGE, page * LESSONS_PER_PAGE), page, pages }
}

export function sortMark(state: TableUrlState, column: string): string {
  if (state.sort?.column !== column) return ''
  return state.sort.direction === 'asc' ? ' ↑' : ' ↓'
}

/** Pretends to be a request: it takes a moment, can be cancelled and can fail. */
export function saveLesson(refuse: boolean, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (refuse) reject(new Error('refused'))
      else resolve()
    }, 900)
    signal?.addEventListener('abort', () => clearTimeout(timer), { once: true })
  })
}

export function scrollText(texts: StateHooksTexts, scroll: ScrollPositionSnapshot, calls: number): string {
  return texts.scrolled(scroll.y, texts.direction[scroll.directionY], calls)
}

export function fullscreenText(texts: StateHooksTexts, state: FullscreenSnapshot): string {
  return state.isFullscreen ? texts.fullscreenOff : texts.fullscreenOn
}

export function speechText(texts: StateHooksTexts, state: SpeechSynthesisSnapshot): string {
  if (!state.available) return texts.speechMissing
  return state.selectedVoice ? texts.voice(state.selectedVoice.name) : texts.voiceMissing
}

export function dictationText(texts: StateHooksTexts, state: DictationSnapshot): string {
  if (!state.supported) return texts.dictationMissing
  if (state.status === 'consent-required') return texts.dictationAsk
  if (state.status === 'error') return texts.dictationError
  return state.listening ? texts.listening : ''
}
