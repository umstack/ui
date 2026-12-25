import type { DiffViewerLabels } from '@umstack/core'
import { getContentLocale } from './i18n'

const plurals = new Intl.PluralRules('uk')
/** Picks the Ukrainian form after a number: 1 рядок, 2 рядки, 5 рядків. */
function form(count: number, one: string, few: string, many: string): string {
  const rule = plurals.select(count)
  return `${count} ${rule === 'one' ? one : rule === 'few' ? few : many}`
}
const lines = (count: number) => form(count, 'рядок', 'рядки', 'рядків')

export const ukrainianDiffLabels: DiffViewerLabels = {
  before: 'Було',
  after: 'Стало',
  line: 'Рядок',
  text: 'Порівняння текстів',
  removedLine: 'Вилучений рядок:',
  addedLine: 'Доданий рядок:',
  emptyLine: 'порожній',
  spaces: count => form(count, 'пробіл', 'пробіли', 'пробілів'),
  removedStart: 'вилучено:',
  removedEnd: 'кінець вилученого тексту',
  addedStart: 'додано:',
  addedEnd: 'кінець доданого тексту',
  previous: 'Попередня зміна',
  next: 'Наступна зміна',
  view: 'Вигляд',
  split: 'Поруч',
  unified: 'Одна колонка',
  comparing: 'Порівнюємо…',
  same: 'Тексти однакові.',
  summary: ({ changes, removed, added }) => `${form(changes, 'зміна', 'зміни', 'змін')}. Вилучено: ${lines(removed)}. Додано: ${lines(added)}`,
  position: (change, changes) => `Зміна ${change} з ${changes}`,
  showUnchanged: count => `Показати без змін: ${lines(count)}`,
  hideUnchanged: count => `Сховати без змін: ${lines(count)}`,
  previousPart: 'Попередня частина',
  nextPart: 'Наступна частина',
  part: (part, parts) => `Частина ${part} з ${parts}`,
  tooLong: limit => `Тексти задовгі для порівняння тут. Обмеження для кожного тексту, символів: ${limit.toLocaleString('uk')}.`,
}

const english = {
  name: 'Course rules',
  oldText: `Course rules

1. Lectures start at 9:00 in room 214.
2. Students submit home assignments by email.
3. Each assignment is worth 10 points.
4. Late work is accepted within three days.
5. Attendance is recorded at every seminar.
6. Questions are answered on the course forum.
7. The reading list is published each Monday.
8. The final exam takes two hours.
9. Results appear within ten days.`,
  newText: `Course rules

1. Lectures start at 9:30 in room 214.
2. Students submit home assignments in the course portal.
3. Each assignment is worth 10 points.
4. Late work is accepted within three days.
5. Attendance is recorded at every seminar.
6. Questions are answered on the course forum.
7. The reading list is published each Monday.
8. The final exam takes three hours.
9. Results appear within ten days.
10. An appeal can be filed within two days.`,
}
const ukrainian = {
  name: 'Правила курсу',
  oldText: `Правила курсу

1. Лекції починаються о 9:00 в аудиторії 214.
2. Студенти надсилають домашні роботи електронною поштою.
3. Кожна робота оцінюється в 10 балів.
4. Пізні роботи приймаються протягом трьох днів.
5. Відвідування фіксується на кожному семінарі.
6. Відповіді на запитання з’являються на форумі курсу.
7. Список літератури оновлюється щопонеділка.
8. Підсумковий іспит триває дві години.
9. Обов'язковий обсяг курсової роботи — 20 сторінок.`,
  newText: `Правила курсу

1. Лекції починаються о 9:30 в аудиторії 214.
2. Студенти надсилають домашні роботи через портал курсу.
3. Кожна робота оцінюється в 10 балів.
4. Пізні роботи приймаються протягом трьох днів.
5. Відвідування фіксується на кожному семінарі.
6. Відповіді на запитання з’являються на форумі курсу.
7. Список літератури оновлюється щопонеділка.
8. Підсумковий іспит триває три години.
9. Обов'язковий обсяг курсової роботи — 25 сторінок.
10. Апеляцію можна подати протягом двох днів.`,
}

/** Texts and labels in the language of the page. */
export function diffExample(locale = getContentLocale()) {
  return locale === 'uk' ? { ...ukrainian, lang: 'uk', labels: ukrainianDiffLabels } : { ...english, lang: 'en', labels: {} }
}

/** Two long documents just below the default limit of a million characters each. */
export function longDocuments(): { oldText: string; newText: string } {
  const { oldText } = diffExample()
  const paragraphs = oldText.split('\n').slice(2)
  const oldLines: string[] = [], newLines: string[] = []
  for (let line = 0, length = 0; length < 950_000; line++) {
    const text = `§ ${line + 1}. ${paragraphs[line % paragraphs.length]}`
    length += text.length + 1
    oldLines.push(text)
    if (line % 250 !== 249) newLines.push(text)
    if (line % 90 === 45) newLines.push(`§ ${line + 1}*`)
  }
  return { oldText: oldLines.join('\n'), newText: newLines.join('\n') }
}
