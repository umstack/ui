import { createPasswordRules } from '@umstack/core'
import type {
  CascadingSelectLevel,
  ChoiceCardOption,
  RepeatableField,
  SurveyQuestion,
  SurveyScaleOption,
  UnitOption,
} from '@umstack/core'
import { getLocale } from './i18n'

export function formBasicsTexts() {
  const uk = getLocale() === 'uk'
  return {
    uk,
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

    cascadeLabel: uk ? 'Навчальний підрозділ' : 'Academic unit',
    cascadeDesc: uk ? 'Оберіть факультет, кафедру та групу. Пізні відповіді попереднього вибору ігноруються.' : 'Choose faculty, department, and group. Late responses from earlier picks are ignored.',

    passwordLabel: uk ? 'Новий пароль' : 'New password',
    passwordDesc: uk ? 'Вставка з менеджера паролів завжди дозволена.' : 'Pasting from a password manager is always allowed.',
    passwordRules: uk ? [
      { id: 'min-length', label: 'Щонайменше 12 символів', test: (v: string) => [...v].length >= 12 },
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

    unitLabel: uk ? 'Об’єм або вага посилки' : 'Package measurement',
    unitFixedLabel: uk ? 'Площа аудиторії' : 'Room area',
    units: (uk ? [
      { value: 'kg', symbol: 'кг', label: 'кілограмів' },
      { value: 'm2', symbol: 'м²', label: 'квадратних метрів' },
      { value: 'l', symbol: 'л', label: 'літрів' },
    ] : [
      { value: 'kg', symbol: 'kg', label: 'kilograms' },
      { value: 'm2', symbol: 'm²', label: 'square metres' },
      { value: 'l', symbol: 'L', label: 'litres' },
    ]) as UnitOption[],

    ukNameLabel: uk ? 'ПІБ студента' : 'Student full name',
    ukNameDesc: uk ? 'Вставте повне ПІБ в одне поле — воно розділиться на частини. По батькові необов’язкове.' : 'Paste a full name into any input to split it into parts. Patronymic is optional.',
    ukNameLabels: uk ? {
      surname: 'Прізвище',
      firstName: 'Ім’я',
      patronymic: 'По батькові',
      patronymicHint: 'Необов’язково',
    } : undefined,

    addressLabel: uk ? 'Поштова адреса' : 'Postal address',
    addressLabels: uk ? {
      region: 'Область',
      city: 'Місто / населений пункт',
      street: 'Вулиця',
      building: 'Будинок / квартира',
      postcode: 'Поштовий індекс',
    } : undefined,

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
