import { createPasswordRules } from '@umstack/core'
import type {
  AddressFieldLabels,
  CascadingSelectLabels,
  CascadingSelectLevel,
  ChoiceCardOption,
  ChoiceCardsLabels,
  ConsentFieldLabels,
  PasswordFieldLabels,
  RatingLabels,
  RepeatableField,
  RepeatableRowsLabels,
  SlugFieldLabels,
  SurveyGridLabels,
  SurveyQuestion,
  SurveyScaleOption,
  TagInputLabels,
  UkrainianNameFieldLabels,
  UnitFieldLabels,
  UnitOption,
} from '@umstack/core'
import { getContentLocale } from './i18n'

/** Every built-in text of the 12 fields in Ukrainian. An application passes the ones it needs as `labels`. */
const ukLabels = {
  tagInput: {
    list: 'Додані адреси',
    remove: 'Вилучити {value}',
    required: 'Додайте хоча б одну адресу.',
    invalid: '«{value}» не підходить. Перевірте значення та спробуйте ще раз.',
    invalidEmail: '«{value}» — не адреса e-mail.',
    invalidUrl: '«{value}» — не вебадреса.',
    duplicate: '«{value}» уже додано.',
    maxTags: 'Можна додати не більше ніж {max}.',
    added: 'Додано {value}.',
    addedMany: 'Додано: {count}.',
    removed: 'Вилучено {value}.',
    pasteSummary: 'Додано: {added}. Пропущено: {skipped}.',
    skippedDuplicates: 'повтори — {count} ({values})',
    skippedInvalid: 'з помилкою — {count} ({values})',
    skippedLimit: 'понад ліміт — {count} ({values})',
  } satisfies Partial<TagInputLabels>,
  repeatableRows: {
    rowLabel: 'Учасник {index}',
    add: 'Додати учасника',
    duplicateText: 'Копіювати',
    duplicate: 'Копіювати рядок {index}',
    removeText: 'Вилучити',
    remove: 'Вилучити рядок {index}',
    moveUp: 'Перемістити рядок {index} вище',
    moveDown: 'Перемістити рядок {index} нижче',
    empty: 'Поки що нікого немає.',
    fieldRequired: 'Заповніть поле «{label}».',
    choose: 'Оберіть…',
    required: 'Додайте хоча б одного учасника.',
    minRows: 'Найменша кількість рядків: {min}.',
    maxRows: 'Найбільша кількість рядків: {max}.',
    added: 'Додано рядок {index} з {total}.',
    duplicated: 'Рядок {from} скопійовано в рядок {to}.',
    removed: 'Рядок {index} вилучено.',
    moved: 'Рядок {from} тепер на місці {to} з {total}.',
  } satisfies Partial<RepeatableRowsLabels>,
  cascadingSelect: {
    placeholder: '{label}: оберіть',
    loading: '{label}: завантаження…',
    loadError: '{label}: не вдалося завантажити. Спробуйте ще раз.',
    retry: '{label}: спробувати ще раз',
    empty: '{label}: немає варіантів.',
    loaded: '{label}: доступно варіантів — {count}.',
    required: 'Оберіть значення на кожному рівні.',
    removed: '{label}: збереженого варіанта вже немає. Оберіть інший.',
  } satisfies Partial<CascadingSelectLabels>,
  passwordField: {
    show: 'Показати пароль',
    hide: 'Сховати пароль',
    shownStatus: 'Пароль видно.',
    hiddenStatus: 'Пароль сховано.',
    rulesHeading: 'Вимоги до пароля',
    ruleMet: 'Виконано',
    ruleUnmet: 'Не виконано',
    required: 'Введіть пароль.',
    rulesIncomplete: 'Пароль відповідає не всім вимогам.',
    tooShort: 'Додайте символів: потрібно щонайменше {min}.',
    tooLong: 'Скоротіть: найбільша кількість символів — {max}.',
  } satisfies Partial<PasswordFieldLabels>,
  choiceCards: {
    required: 'Оберіть хоча б один варіант.',
    selected: 'Обрано: {title}.',
    deselected: 'Вибір знято: {title}.',
  } satisfies Partial<ChoiceCardsLabels>,
  surveyGrid: {
    questionColumn: 'Запитання',
    required: 'Дайте відповідь на кожне запитання. Залишилися: {questions}.',
    answered: '{question}: {choice}.',
  } satisfies Partial<SurveyGridLabels>,
  rating: {
    item: '{value} з {max}',
    itemSingular: '1 з {max}',
    clear: 'Скасувати оцінку',
    required: 'Поставте оцінку.',
    selected: 'Оцінка: {value} з {max}.',
    cleared: 'Оцінку скасовано.',
  } satisfies Partial<RatingLabels>,
  unitField: {
    unit: 'Одиниця',
    required: 'Введіть значення.',
    invalid: 'Введіть число.',
    negative: 'Введіть число, не менше за нуль.',
    min: 'Введіть значення, не менше за {min}.',
    max: 'Введіть значення, не більше за {max}.',
    step: 'Число має ділитися на {step}.',
  } satisfies Partial<UnitFieldLabels>,
  ukrainianNameField: {
    surname: 'Прізвище',
    firstName: 'Ім’я',
    patronymic: 'По батькові',
    patronymicHint: 'Необов’язково',
    required: 'Введіть прізвище та ім’я.',
    pastedFullName: 'Повне ім’я розділено на частини. Перевірте кожну.',
    undoPaste: 'Повернути як було',
    pasteUndone: 'Текст знову в одному полі.',
  } satisfies Partial<UkrainianNameFieldLabels>,
  addressField: {
    region: 'Область',
    city: 'Місто або село',
    street: 'Вулиця',
    building: 'Будинок, квартира',
    postcode: 'Поштовий індекс',
    required: 'Заповніть усі обов’язкові поля адреси.',
    invalidPostcode: 'Введіть індекс із 5 цифр.',
    otherPostcode: 'Перевірте поштовий індекс.',
  } satisfies Partial<AddressFieldLabels>,
  consentField: {
    versionPrefix: 'Версія',
    required: 'Щоб продовжити, поставте позначку про згоду.',
    textUpdated: 'Текст згоди змінився. Прочитайте його та погодьтеся ще раз.',
  } satisfies Partial<ConsentFieldLabels>,
  slugField: {
    followTitle: 'Брати з назви',
    followingStatus: 'Вебадреса знову змінюється разом із назвою.',
    required: 'Введіть вебадресу.',
    invalid: 'Використовуйте лише малі латинські літери, цифри та дефіси.',
    tooLong: 'Скоротіть: найбільша кількість символів — {max}.',
    titleUnusable: 'З цієї назви не можна скласти адресу. Введіть її латинськими літерами.',
  } satisfies Partial<SlugFieldLabels>,
}

export function formBasicsTexts() {
  const uk = getContentLocale() === 'uk'
  const labels: Partial<typeof ukLabels> = uk ? ukLabels : {}
  return {
    uk,
    labels,
    submit: uk ? 'Надіслати' : 'Submit',
    reset: uk ? 'Скинути' : 'Reset',
    submitted: uk ? 'Надіслано' : 'Submitted',
    notSubmitted: uk ? 'Ще не надіслано' : 'Not submitted yet',
    nativeForm: uk ? 'Нативна форма' : 'Native form',
    variants: uk ? 'Варіанти' : 'Variants',
    states: uk ? 'Стани' : 'States',
    rtl: uk ? 'Сторінка справа наліво' : 'Right-to-left',
    disabled: uk ? 'Вимкнене' : 'Disabled',
    readOnly: uk ? 'Лише для читання' : 'Read only',

    tagLabel: uk ? 'Запросити за e-mail' : 'Invite by email',
    tagDesc: uk ? 'Введіть або вставте кілька адрес через кому, крапку з комою чи з нового рядка.' : 'Type or paste emails separated by commas, semicolons, or new lines.',
    tagPlaceholder: uk ? 'olena@edu.ua, petro@edu.ua' : 'olena@edu.ua, petro@edu.ua',

    rowsLabel: uk ? 'Учасники проєкту' : 'Project team members',
    rowsDesc: uk ? 'Додайте від 1 до 4 учасників, копіюйте або змінюйте порядок.' : 'Add 1 to 4 members, duplicate, or reorder rows.',
    rowsFields: (uk ? [
      { name: 'name', label: 'Ім’я', placeholder: 'Олена Коваль', required: true },
      { name: 'role', label: 'Роль', type: 'select', defaultValue: 'member', options: [{ value: 'lead', label: 'Керівник' }, { value: 'member', label: 'Учасник' }] },
    ] : [
      { name: 'name', label: 'Name', placeholder: 'Olena Koval', required: true },
      { name: 'role', label: 'Role', type: 'select', defaultValue: 'member', options: [{ value: 'lead', label: 'Lead' }, { value: 'member', label: 'Member' }] },
    ]) as RepeatableField[],
    rowsDefault: [{ name: uk ? 'Олена Коваль' : 'Olena Koval', role: 'lead' }],

    cascadeLabel: uk ? 'Навчальний підрозділ' : 'Academic unit',
    cascadeDesc: uk ? 'Оберіть факультет, кафедру та групу. Запізнілі відповіді для попереднього вибору не враховуються.' : 'Choose faculty, department, and group. Late responses from earlier picks are ignored.',

    passwordLabel: uk ? 'Новий пароль' : 'New password',
    passwordDesc: uk ? 'Вставка з менеджера паролів завжди дозволена.' : 'Pasting from a password manager is always allowed.',
    passwordRules: uk ? [
      { id: 'min-length', label: 'Щонайменше 12 символів', test: (v: string) => [...v.normalize('NFC')].length >= 12 },
      { id: 'edge-spaces', label: 'Без пробілів на початку або в кінці', test: (v: string) => v.length > 0 && v === v.trim() },
    ] : createPasswordRules({ minLength: 12, disallowEdgeSpaces: true }),

    choiceLabel: uk ? 'Формат навчання' : 'Course format',
    choiceOptions: (uk ? [
      { value: 'online', title: 'Онлайн', description: 'Живі заняття та записи лекцій.', imageSrc: '/avatar-demo.svg', badge: 'Популярний' },
      { value: 'campus', title: 'В аудиторії', description: 'Очні семінари та лабораторії.', imageSrc: '/avatar-demo.svg' },
      { value: 'hybrid', title: 'Змішаний', description: 'Лекції онлайн, практика на кампусі.', imageSrc: '/avatar-demo.svg' },
    ] : [
      { value: 'online', title: 'Online', description: 'Live streams and recorded lectures.', imageSrc: '/avatar-demo.svg', badge: 'Popular' },
      { value: 'campus', title: 'On campus', description: 'In-person seminars and labs.', imageSrc: '/avatar-demo.svg' },
      { value: 'hybrid', title: 'Hybrid', description: 'Online lectures with campus labs.', imageSrc: '/avatar-demo.svg' },
    ]) as ChoiceCardOption[],

    surveyLabel: uk ? 'Оцінка курсу' : 'Course feedback',
    surveyScale: (uk ? [
      { value: '1', label: 'Зовсім ні' },
      { value: '2', label: 'Нейтрально' },
      { value: '3', label: 'Повністю так' },
    ] : [
      { value: '1', label: 'Disagree' },
      { value: '2', label: 'Neutral' },
      { value: '3', label: 'Agree' },
    ]) as SurveyScaleOption[],
    surveyQuestions: (uk ? [
      { id: 'clarity', label: 'Цілі курсу були зрозумілими' },
      { id: 'practice', label: 'Практичні завдання допомогли закріпити матеріал' },
      { id: 'pace', label: 'Темп занять був комфортним' },
    ] : [
      { id: 'clarity', label: 'Course goals were clear' },
      { id: 'practice', label: 'Assignments reinforced the material' },
      { id: 'pace', label: 'The pace was comfortable' },
    ]) as SurveyQuestion[],

    ratingLabel: uk ? 'Оцінка лекції' : 'Lecture rating',
    ratingNumberLabel: uk ? 'Шкала від 1 до 10' : 'Scale from 1 to 10',

    unitLabel: uk ? 'Вага або об’єм посилки' : 'Package weight or volume',
    unitFixedLabel: uk ? 'Площа аудиторії' : 'Room area',
    units: (uk ? [
      { value: 'kg', symbol: 'кг', label: 'кілограмів' },
      { value: 'l', symbol: 'л', label: 'літрів' },
    ] : [
      { value: 'kg', symbol: 'kg', label: 'kilograms' },
      { value: 'l', symbol: 'L', label: 'litres' },
    ]) as UnitOption[],

    ukNameLabel: uk ? 'ПІБ студента' : 'Student full name',
    ukNameDesc: uk ? 'Вставте повне ПІБ в одне поле — воно розділиться на частини. По батькові необов’язкове.' : 'Paste a full name into any input to split it into parts. Patronymic is optional.',

    addressLabel: uk ? 'Поштова адреса' : 'Postal address',

    consentText: uk
      ? 'Я погоджуюся на обробку персональних даних для зарахування на курс.'
      : 'I agree to the processing of my personal data for course enrollment.',
    consentVersion: '2026-09-v1',

    slugTitleLabel: uk ? 'Назва курсу' : 'Course title',
    slugLabel: uk ? 'Вебадреса курсу' : 'Course web address',
    slugDefaultTitle: uk ? 'Вступ до лінійної алгебри' : 'Introduction to Linear Algebra',
  }
}

export function createAcademicLevels(uk: boolean): CascadingSelectLevel[] {
  return [
    {
      id: 'faculty',
      label: uk ? 'Факультет' : 'Faculty',
      name: 'faculty',
      options: uk ? [
        { value: 'fiot', label: 'ФІОТ' },
        { value: 'fpm', label: 'ФПМ' },
      ] : [
        { value: 'science', label: 'Faculty of Science' },
        { value: 'arts', label: 'Faculty of Arts' },
      ],
    },
    {
      id: 'department',
      label: uk ? 'Кафедра' : 'Department',
      name: 'department',
      loadOptions: async ([faculty]) => {
        if (faculty === 'fiot' || faculty === 'science') {
          return uk
            ? [{ value: 'ipi', label: 'Інформатика та інженерія' }, { value: 'ot', label: 'Обчислювальна техніка' }]
            : [{ value: 'cs', label: 'Computer Science' }, { value: 'math', label: 'Mathematics' }]
        }
        return uk
          ? [{ value: 'pm', label: 'Прикладна математика' }]
          : [{ value: 'music', label: 'Music' }, { value: 'history', label: 'History' }]
      },
    },
    {
      id: 'group',
      label: uk ? 'Група' : 'Group',
      name: 'group',
      loadOptions: async ([, dept]) => {
        if (dept === 'ipi' || dept === 'cs') return [{ value: 'cs-21', label: 'CS-21' }, { value: 'cs-22', label: 'CS-22' }]
        if (dept === 'ot' || dept === 'math') return [{ value: 'ma-11', label: 'MA-11' }]
        return [{ value: 'gr-11', label: 'GR-11' }, { value: 'gr-12', label: 'GR-12' }]
      },
    },
  ]
}
