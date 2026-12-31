import type { RichSelectOption, VirtualTableColumn, VirtualTableRow } from '@umstack/core'
/** Languages of the sample content. */
type DemoLocale = 'en' | 'uk'

const picture = (color: string, letter: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${color}"/><text x="16" y="22" font-size="16" text-anchor="middle" fill="#fff" font-family="sans-serif">${letter}</text></svg>`)}`

interface RichSelectSample {
  label: string
  severalLabel: string
  description: string
  placeholder: string
  options: RichSelectOption[]
}

export const richSelectData: Record<DemoLocale, RichSelectSample> = {
  en: {
    label: 'Course teacher',
    severalLabel: 'Exam committee',
    description: 'The teacher gets an email about the course.',
    placeholder: 'Choose a teacher',
    options: [
      { value: 'kovalenko', label: 'Olena Kovalenko', description: 'Professor, algorithms', image: picture('#1d4ed8', 'O'), group: 'Computer Science', trailing: '3 courses' },
      { value: 'melnyk', label: 'Taras Melnyk', description: 'Lecturer, databases', image: picture('#047857', 'T'), group: 'Computer Science', trailing: '5 courses' },
      { value: 'bondar', label: 'Iryna Bondar', description: 'On leave until spring', image: picture('#525252', 'I'), group: 'Computer Science', disabled: true },
      { value: 'shevchuk', label: 'Andrii Shevchuk', description: 'Professor, geometry', image: picture('#b45309', 'A'), group: 'Mathematics', trailing: '2 courses' },
      { value: 'lysenko', label: 'Maria Lysenko', description: 'Lecturer, statistics', image: picture('#be185d', 'M'), group: 'Mathematics', trailing: '4 courses' },
    ],
  },
  uk: {
    label: 'Викладач курсу',
    severalLabel: 'Екзаменаційна комісія',
    description: 'Викладач отримає лист про курс.',
    placeholder: 'Виберіть викладача',
    options: [
      { value: 'kovalenko', label: 'Олена Коваленко', description: 'Професорка, алгоритми', image: picture('#1d4ed8', 'О'), group: 'Інформатика', trailing: '3 курси' },
      { value: 'melnyk', label: 'Тарас Мельник', description: 'Викладач, бази даних', image: picture('#047857', 'Т'), group: 'Інформатика', trailing: '5 курсів' },
      { value: 'bondar', label: 'Ірина Бондар', description: 'У відпустці до весни', image: picture('#525252', 'І'), group: 'Інформатика', disabled: true },
      { value: 'shevchuk', label: 'Андрій Шевчук', description: 'Професор, геометрія', image: picture('#b45309', 'А'), group: 'Математика', trailing: '2 курси' },
      { value: 'lysenko', label: 'Марія Лисенко', description: 'Викладачка, статистика', image: picture('#be185d', 'М'), group: 'Математика', trailing: '4 курси' },
    ],
  },
}

const words = {
  en: {
    label: 'Payments of all students',
    columns: ['Student', 'Group', 'Amount, UAH', 'Paid on'],
    first: ['Olena', 'Taras', 'Iryna', 'Andrii', 'Maria', 'Ivan', 'Sofia'],
    last: ['Kovalenko', 'Melnyk', 'Bondar', 'Shevchuk', 'Lysenko', 'Tkachenko', 'Kravchuk', 'Polishchuk'],
    groups: ['CS-21', 'CS-22', 'MA-21', 'LAW-23', 'PH-22'],
  },
  uk: {
    label: 'Оплати всіх студентів',
    columns: ['Студент', 'Група', 'Сума, грн', 'Оплачено'],
    first: ['Олена', 'Тарас', 'Ірина', 'Андрій', 'Марія', 'Іван', 'Софія'],
    last: ['Коваленко', 'Мельник', 'Бондар', 'Шевчук', 'Лисенко', 'Ткаченко', 'Кравчук', 'Поліщук'],
    groups: ['КН-21', 'КН-22', 'МА-21', 'ПР-23', 'ФІ-22'],
  },
}

/** The same rows every time, so that the page of a server and tests do not differ. */
function payments(locale: DemoLocale, count: number): VirtualTableRow[] {
  const { first, last, groups } = words[locale]
  return Array.from({ length: count }, (_, index) => ({
    id: `payment-${index + 1}`,
    student: `${last[(index * 5) % last.length]} ${first[(index * 3) % first.length]}`,
    group: groups[(index * 7) % groups.length],
    amount: 1000 + (index * 7919) % 24000,
    paid: new Date(2026, (index * 11) % 12, 1 + (index * 17) % 28),
  }))
}

const cached: Partial<Record<DemoLocale, { label: string; columns: VirtualTableColumn[]; rows: VirtualTableRow[] }>> = {}

/** Ten thousand payments. They are made when a page asks for them. */
export function virtualTableData(locale: DemoLocale) {
  const { label, columns: [student, group, amount, paid] } = words[locale]
  return cached[locale] ??= {
    label,
    columns: [
      { key: 'student', label: student!, width: 220, sortable: true },
      { key: 'group', label: group!, sortable: true },
      { key: 'amount', label: amount!, align: 'end', sortable: true },
      { key: 'paid', label: paid!, sortable: true },
    ],
    rows: payments(locale, 10_000),
  }
}
