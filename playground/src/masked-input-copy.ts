import { getContentLocale } from './i18n'

const en = {
  company: 'Company details', person: 'Shown and raw value', own: 'Your own mask', looks: 'Variants', sizes: 'Sizes',
  states: 'States', wrong: 'When not to use a mask',
  edrpou: 'Company code (ЄДРПОУ)', edrpouHelp: '8 digits', edrpouShort: 'Enter all 8 digits of the company code.',
  rnokpp: 'Tax number (РНОКПП)', rnokppHelp: '10 digits. Try typing letters: they are ignored.',
  iban: 'Bank account (IBAN)', ibanHelp: 'Type or paste it with or without UA and spaces', ibanShort: 'A Ukrainian IBAN has 29 characters.',
  date: 'Registration date', dateHelp: 'Try 1.3.2024, or paste 2024-03-01', datePlaceholder: 'DD.MM.YYYY', dateShort: 'Enter the day, month, and year.',
  plate: 'Car plate', plateHelp: 'Letters of any alphabet, shown in upper case. Pattern: ЛЛ #### ЛЛ',
  room: 'Locker code', roomHelp: 'A custom slot that takes only A to F and digits',
  name: 'Full name', nameHelp: 'A plain Input. Names have hyphens, apostrophes, spaces, and any length.',
  save: 'Save details', reset: 'Reset', nothing: 'Nothing sent yet', sent: 'Sent to the server', shown: 'Shown', raw: 'Raw', complete: 'Complete',
  yes: 'yes', no: 'no', empty: 'empty', disabled: 'Disabled', readOnly: 'Read only', error: 'With error', errorText: 'No company has this code. Check the digits',
}
const uk: typeof en = {
  company: 'Реквізити компанії', person: 'Показане й сире значення', own: 'Власна маска', looks: 'Варіанти', sizes: 'Розміри',
  states: 'Стани', wrong: 'Коли маска не підходить',
  edrpou: 'Код ЄДРПОУ', edrpouHelp: '8 цифр', edrpouShort: 'Введіть усі 8 цифр коду ЄДРПОУ.',
  rnokpp: 'РНОКПП', rnokppHelp: '10 цифр. Спробуйте ввести літери: поле їх пропустить.',
  iban: 'Рахунок (IBAN)', ibanHelp: 'Введіть або вставте з UA й пробілами чи без них', ibanShort: 'Український IBAN має 29 символів.',
  date: 'Дата реєстрації', dateHelp: 'Спробуйте 1.3.2024 або вставте 2024-03-01', datePlaceholder: 'ДД.ММ.РРРР', dateShort: 'Введіть день, місяць і рік.',
  plate: 'Номер авто', plateHelp: 'Літери будь-якої абетки, показані великими. Шаблон: ЛЛ #### ЛЛ',
  room: 'Код шафки', roomHelp: 'Власна позиція, що приймає лише цифри й літери від A до F',
  name: 'Повне ім’я', nameHelp: 'Звичайний Input. В іменах бувають дефіси, апострофи, пробіли й будь-яка довжина.',
  save: 'Зберегти реквізити', reset: 'Скинути', nothing: 'Ще нічого не надіслано', sent: 'Надіслано на сервер', shown: 'Показано', raw: 'Сире', complete: 'Повне',
  yes: 'так', no: 'ні', empty: 'порожньо', disabled: 'Вимкнене', readOnly: 'Лише читання', error: 'З помилкою', errorText: 'Компанії з таким кодом немає. Перевірте цифри',
}

/** Sample texts for every MaskedInput demo, in the language of the page. */
export const maskedInputCopy = () => getContentLocale() === 'uk' ? uk : en

/** The raw value, or a word that says there is none. */
export const rawText = (value: FormDataEntryValue | null) => String(value ?? '') || maskedInputCopy().empty
