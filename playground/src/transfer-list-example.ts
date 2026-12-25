import type { TransferListItem, TransferListLabels } from '@umstack/core'
import { getContentLocale } from './i18n'

const ukPlural = new Intl.PluralRules('uk')
const ukItems = (count: number) => `${count} ${{ one: 'елемент', few: 'елементи' }[ukPlural.select(count) as 'one' | 'few'] ?? 'елементів'}`
const ukMatches = (count: number) => `${count} ${{ one: 'збіг', few: 'збіги' }[ukPlural.select(count) as 'one' | 'few'] ?? 'збігів'}`

const ukLabels: TransferListLabels = {
  field: 'Список перенесення',
  available: 'Доступні',
  chosen: 'Вибрані',
  search: 'Пошук',
  selectAll: 'Позначити всі',
  selectShown: 'Позначити всі показані',
  moveUp: 'Перемістити вище',
  moveDown: 'Перемістити нижче',
  empty: 'Немає елементів',
  noResults: 'Нічого не знайдено',
  required: 'Виберіть принаймні один елемент.',
  move: destination => `Перемістити позначені до списку «${destination}»`,
  count: (selected, total, hidden) => selected
    ? `Позначено ${selected} з ${total}${hidden ? `, не показано ${hidden}` : ''}`
    : ukItems(total),
  results: ukMatches,
  moved: (count, destination, item) => `${item ?? ukItems(count)}: переміщено до списку «${destination}».`,
  reordered: (count, position, total, item) => `${item ?? ukItems(count)}: позиція ${position} з ${total}.`,
}

/** Sample content and component texts in the language of the page. */
export function transferListExample() {
  const uk = getContentLocale() === 'uk'
  const pick = (english: string, ukrainian: string) => uk ? ukrainian : english
  const group = (number: number) => pick(`Group ${number}`, `Група ${number}`)
  const students: TransferListItem[] = [
    { value: 'bondar', label: pick('Anna Bondar', 'Анна Бондар'), description: group(1) },
    { value: 'hrytsenko', label: pick('Bohdan Hrytsenko', 'Богдан Гриценко'), description: group(2) },
    { value: 'kovalenko', label: pick('Daryna Kovalenko', 'Дарина Коваленко'), description: group(1) },
    { value: 'lysenko', label: pick('Ihor Lysenko', 'Ігор Лисенко'), description: pick('On leave', 'В академічній відпустці'), disabled: true },
    { value: 'melnyk', label: pick('Maria Melnyk', 'Марія Мельник'), description: group(2) },
    { value: 'polishchuk', label: pick('Oleh Polishchuk', 'Олег Поліщук'), description: group(3) },
    { value: 'savchenko', label: pick('Sofia Savchenko', 'Софія Савченко'), description: group(1) },
    { value: 'tkachenko', label: pick('Yurii Tkachenko', 'Юрій Ткаченко'), description: group(3) },
  ]
  const columns: TransferListItem[] = [
    { value: 'name', label: pick('Full name', 'Повне ім’я'), description: pick('Always included', 'Завжди в таблиці'), disabled: true },
    { value: 'group', label: pick('Group', 'Група') },
    { value: 'email', label: pick('Email', 'Електронна пошта') },
    { value: 'attendance', label: pick('Attendance', 'Відвідування') },
    { value: 'grade', label: pick('Final grade', 'Підсумкова оцінка') },
    { value: 'credits', label: pick('Credits', 'Кредити') },
  ]
  return {
    labels: uk ? ukLabels : {},
    students,
    enrolled: ['melnyk'],
    columns,
    chosenColumns: ['name', 'grade', 'group'],
    text: {
      students: pick('Course students', 'Студенти курсу'),
      studentsHelp: pick('Mark students and move them to the course.', 'Позначте студентів і перемістіть їх на курс.'),
      columns: pick('Exported columns', 'Стовпці для експорту'),
      columnsHelp: pick('The table keeps this order.', 'Таблиця збереже цей порядок.'),
      save: pick('Save', 'Зберегти'),
      reset: pick('Reset', 'Скинути'),
      saved: pick('Saved', 'Збережено'),
      order: pick('Order', 'Порядок'),
      none: pick('none', 'немає'),
      form: pick('Enrollment form', 'Форма зарахування'),
      reorder: pick('Reorder the chosen list', 'Зміна порядку вибраних'),
      narrow: pick('Phone width, without search', 'Ширина телефона, без пошуку'),
      states: pick('Read only, disabled, and error', 'Лише читання, вимкнений стан і помилка'),
      readOnly: pick('Read only', 'Лише читання'),
      disabled: pick('Disabled', 'Вимкнено'),
      error: pick('With error', 'З помилкою'),
      errorMessage: pick('The course is full. Remove one student.', 'На курсі немає місць. Приберіть одного студента.'),
    },
  }
}
