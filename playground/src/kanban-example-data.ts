import type { KanbanColumn, KanbanLabels, KanbanMove } from '@umstack/core'
import { getContentLocale } from './i18n'

const columns: KanbanColumn[] = [
  { value: 'todo', label: 'To do', cards: [
    { value: 'outline', label: 'Write the course outline', description: 'Olena · 12 September' },
    { value: 'video', label: 'Record the first lecture', description: 'Taras · 15 September' },
    { value: 'quiz', label: 'Prepare the week 1 quiz', description: 'Iryna · 18 September' },
  ] },
  { value: 'progress', label: 'In progress', limit: 2, cards: [
    { value: 'reading', label: 'Choose the reading list', description: 'Olena · 10 September' },
  ] },
  { value: 'review', label: 'Review', limit: 1, cards: [
    { value: 'syllabus', label: 'Check the syllabus', description: 'Dean’s office · today' },
  ] },
  { value: 'done', label: 'Done', cards: [] },
]
const columnsUk: KanbanColumn[] = [
  { value: 'todo', label: 'Заплановано', cards: [
    { value: 'outline', label: 'Написати план курсу', description: 'Олена · 12 вересня' },
    { value: 'video', label: 'Записати першу лекцію', description: 'Тарас · 15 вересня' },
    { value: 'quiz', label: 'Підготувати тест першого тижня', description: 'Ірина · 18 вересня' },
  ] },
  { value: 'progress', label: 'У роботі', limit: 2, cards: [
    { value: 'reading', label: 'Вибрати список літератури', description: 'Олена · 10 вересня' },
  ] },
  { value: 'review', label: 'Перевірка', limit: 1, cards: [
    { value: 'syllabus', label: 'Перевірити силабус', description: 'Деканат · сьогодні' },
  ] },
  { value: 'done', label: 'Готово', cards: [] },
]

const cardForms: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'картка', few: 'картки' }
const labelsUk: KanbanLabels = {
  instructions: 'Натисніть Пробіл або Enter, щоб узяти картку, стрілки, щоб вибрати місце, Пробіл або Enter, щоб покласти її, та Escape, щоб скасувати. Самі стрілки переходять до інших карток.',
  move: card => `Перемістити «${card}»`,
  moveTo: card => `Перемістити «${card}» до…`,
  moveUp: 'Вище',
  moveDown: 'Нижче',
  toColumn: column => `До колонки «${column}»`,
  full: 'Заповнено',
  empty: 'Немає карток',
  count: (count, limit) => {
    const cards = `${count} ${cardForms[new Intl.PluralRules('uk').select(count)] ?? 'карток'}`
    return limit === undefined ? cards : `${cards}, ліміт ${limit}`
  },
  lifted: (card, column, position, count) => `Узято картку «${card}». ${column}, місце ${position} з ${count}.`,
  over: (column, position, count) => `${column}, місце ${position} з ${count}.`,
  columnFull: column => `Колонку «${column}» заповнено.`,
  cancelled: (card, column) => `Переміщення скасовано. Картка «${card}» лишається в колонці «${column}».`,
  moving: (card, column) => `Картка «${card}» переміщується до колонки «${column}»…`,
  moved: (card, column, position, count) => `Картка «${card}» тепер у колонці «${column}», місце ${position} з ${count}.`,
  returned: (card, column) => `Картку «${card}» не переміщено. Вона знову в колонці «${column}».`,
  fixed: card => `Картку «${card}» не можна перемістити.`,
}

const isUk = () => getContentLocale() === 'uk'
export const taskColumns = () => isUk() ? columnsUk : columns
export const taskLabels = (): Partial<KanbanLabels> => isUk() ? labelsUk : {}

export const taskTexts = () => isUk()
  ? {
      name: 'Підготовка курсу', hint: 'До колонки «Готово» можна перемістити лише перевірену картку.',
      saving: 'Збереження…', saved: 'Збережено.', refused: 'Сервер відхилив переміщення: спершу перевірка.',
    }
  : {
      name: 'Course preparation', hint: 'Only a reviewed card can go to Done.',
      saving: 'Saving…', saved: 'Saved.', refused: 'The server refused the move: review comes first.',
    }

/** Stands in for a server that owns the data: a card reaches Done only from Review. */
export async function saveTaskMove({ from, to }: KanbanMove): Promise<boolean> {
  await new Promise(resolve => { setTimeout(resolve, 700) })
  return to !== 'done' || from === 'review' || from === 'done'
}
