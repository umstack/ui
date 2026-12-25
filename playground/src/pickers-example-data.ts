import { formatPlural } from '@umstack/core/plural'
import type {
  CatalogPickerLabels, EmojiPickerOptions, FilterBuilderOptions, FilterFieldDefinition, FilterSummaryLabels, MentionFieldLabels,
  MentionItem, PluralForms,
} from '@umstack/core'
import { filterFields, mentionPeople, sampleCoursesForFilter } from './catalog-example-data'

const found = (forms: PluralForms) => (count: number) => `Знайдено: ${formatPlural(count, forms, { locale: 'uk' })}.`

const ukrainianPeople: MentionItem[] = [
  { value: 'olena', label: 'Олена Коваль', handle: 'olena.koval', description: 'Декан · Математика', keywords: ['olena', 'koval'] },
  { value: 'taras', label: 'Тарас Мельник', handle: 'taras', description: 'Рецензент курсу', keywords: ['taras', 'melnyk'] },
  { value: 'iryna', label: 'Ірина Савченко', handle: 'iryna.s', description: 'Координаторка лабораторії', keywords: ['iryna', 'savchenko'] },
  { value: 'bohdan', label: 'Богдан Бондар', handle: 'bohdan', description: 'Куратор студентів', keywords: ['bohdan', 'bondar'] },
]

const ukrainianFields: FilterFieldDefinition[] = [
  { name: 'title', label: 'Назва курсу', type: 'text', placeholder: 'напр. Алгебра' },
  { name: 'credits', label: 'Кредити', type: 'number', placeholder: '4' },
  { name: 'startsOn', label: 'Дата початку', type: 'date' },
  { name: 'active', label: 'Активний', type: 'boolean' },
  {
    name: 'status',
    label: 'Статус',
    type: 'select',
    options: [
      { value: 'open', label: 'Відкритий' },
      { value: 'draft', label: 'Чернетка' },
      { value: 'archived', label: 'В архіві' },
    ],
  },
]

const ukrainianTitles = ['Лінійна алгебра', 'Органічна хімія', 'Дискретна математика', 'Історія України']

const ukrainianSummary: Partial<FilterSummaryLabels> = {
  and: 'І',
  or: 'АБО',
  booleanTrue: 'так',
  booleanFalse: 'ні',
  operators: {
    equals: '=',
    notEquals: '≠',
    contains: 'містить',
    notContains: 'не містить',
    startsWith: 'починається з',
    endsWith: 'закінчується на',
    gt: '>',
    gte: '≥',
    lt: '<',
    lte: '≤',
    between: 'у межах',
    in: 'одне з',
    isEmpty: 'порожнє',
    isNotEmpty: 'не порожнє',
  },
}

interface PickerTexts {
  people: MentionItem[]
  fields: FilterFieldDefinition[]
  courses: typeof sampleCoursesForFilter
  /** The built-in texts of the components. English is their default. */
  mention?: Partial<MentionFieldLabels>
  filter?: FilterBuilderOptions['labels']
  summary?: Partial<FilterSummaryLabels>
  country?: Partial<CatalogPickerLabels>
  language?: Partial<CatalogPickerLabels>
  timeZone?: Partial<CatalogPickerLabels>
  currency?: Partial<CatalogPickerLabels>
  emoji?: EmojiPickerOptions['labels']
}

export const pickerTexts: Record<'en' | 'uk', PickerTexts> = {
  en: { people: mentionPeople, fields: filterFields, courses: sampleCoursesForFilter },
  uk: {
    people: ukrainianPeople,
    fields: ukrainianFields,
    courses: sampleCoursesForFilter.map((course, index) => ({ ...course, title: ukrainianTitles[index] ?? course.title })),
    mention: {
      field: 'Повідомлення',
      suggestions: 'Кого згадати',
      empty: 'Нікого не знайдено.',
      loading: 'Завантажуємо список людей…',
      failed: 'Не вдалося завантажити список. Введіть ще символ, щоб спробувати знову.',
      results: found({ one: 'людину', few: 'людини', many: 'людей', other: 'людини' }),
      inserted: label => `Додано згадку: ${label}.`,
      required: 'Введіть повідомлення.',
    },
    filter: {
      field: 'Фільтри',
      combinator: 'Спосіб поєднання',
      rule: position => `Умова ${position}`,
      group: position => `Група ${position}`,
      matchAll: 'Усі умови (І)',
      matchAny: 'Будь-яка умова (АБО)',
      selectField: 'Поле',
      selectOperator: 'Умова',
      value: 'Значення',
      valueFrom: 'Від',
      valueTo: 'До',
      booleanTrue: 'Так',
      booleanFalse: 'Ні',
      addRule: 'Додати умову',
      addGroup: 'Додати групу',
      removeRule: 'Видалити умову',
      removeGroup: 'Видалити групу',
      clear: 'Очистити все',
      empty: 'Умов ще немає.',
      required: 'Додайте хоча б одну заповнену умову.',
      invalid: 'Заповніть усі умови фільтра.',
      ruleAdded: 'Умову додано.',
      ruleRemoved: 'Умову видалено.',
      groupAdded: 'Групу умов додано.',
      groupRemoved: 'Групу умов видалено.',
      cleared: 'Усі умови видалено.',
      operators: {
        equals: 'дорівнює',
        notEquals: 'не дорівнює',
        contains: 'містить',
        notContains: 'не містить',
        startsWith: 'починається з',
        endsWith: 'закінчується на',
        gt: 'більше ніж',
        gte: 'щонайменше',
        lt: 'менше ніж',
        lte: 'щонайбільше',
        between: 'у межах',
        in: 'одне з',
        isEmpty: 'порожнє',
        isNotEmpty: 'не порожнє',
      },
    },
    summary: ukrainianSummary,
    country: {
      field: 'Країна',
      placeholder: 'Виберіть країну',
      search: 'Пошук країни',
      clear: 'Очистити країну',
      empty: 'Країн не знайдено.',
      results: found({ one: 'країну', few: 'країни', many: 'країн', other: 'країни' }),
      required: 'Виберіть країну.',
    },
    language: {
      field: 'Мова',
      placeholder: 'Виберіть мову',
      search: 'Пошук мови',
      clear: 'Очистити мову',
      empty: 'Мов не знайдено.',
      results: found({ one: 'мову', few: 'мови', many: 'мов', other: 'мови' }),
      required: 'Виберіть мову.',
    },
    timeZone: {
      field: 'Часовий пояс',
      placeholder: 'Виберіть часовий пояс',
      search: 'Місто або зсув, напр. +2',
      clear: 'Очистити часовий пояс',
      empty: 'Часових поясів не знайдено.',
      results: found({ one: 'часовий пояс', few: 'часові пояси', many: 'часових поясів', other: 'часового поясу' }),
      required: 'Виберіть часовий пояс.',
    },
    currency: {
      field: 'Валюта',
      placeholder: 'Виберіть валюту',
      search: 'Пошук валюти',
      clear: 'Очистити валюту',
      empty: 'Валют не знайдено.',
      results: found({ one: 'валюту', few: 'валюти', many: 'валют', other: 'валюти' }),
      required: 'Виберіть валюту.',
    },
    emoji: {
      field: 'Емодзі',
      placeholder: 'Виберіть емодзі',
      search: 'Пошук емодзі',
      clear: 'Очистити емодзі',
      empty: 'Емодзі не знайдено.',
      results: count => `Знайдено емодзі: ${count}.`,
      selected: name => `Вибрано: ${name}.`,
      skinTone: 'Відтінок шкіри',
      skinTones: {
        '': 'Стандартний відтінок',
        '\u{1F3FB}': 'Світлий відтінок',
        '\u{1F3FC}': 'Помірно світлий відтінок',
        '\u{1F3FD}': 'Середній відтінок',
        '\u{1F3FE}': 'Помірно темний відтінок',
        '\u{1F3FF}': 'Темний відтінок',
      },
      categories: {
        recent: 'Нещодавні',
        smileys: 'Смайли та емоції',
        gestures: 'Люди та жести',
        nature: 'Природа і тварини',
        food: 'Їжа та напої',
        travel: 'Подорожі та місця',
        activities: 'Дозвілля',
        objects: 'Предмети',
        symbols: 'Символи та прапори',
      },
      required: 'Виберіть емодзі.',
    },
  },
}

/** Stands in for a people search on a server. The query "error" shows a failed request. */
export function createPeopleLoader(people: readonly MentionItem[], delay = 500) {
  return (query: string, { signal }: { signal: AbortSignal }): Promise<MentionItem[]> => new Promise((resolve, reject) => {
    const text = query.toLocaleLowerCase('uk')
    const timer = setTimeout(() => {
      if (text === 'error') reject(new Error('People search failed'))
      else resolve(people.filter(item => [item.label, item.handle ?? '', ...item.keywords ?? []]
        .some(part => part.toLocaleLowerCase('uk').includes(text))))
    }, delay)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    }, { once: true })
  })
}
