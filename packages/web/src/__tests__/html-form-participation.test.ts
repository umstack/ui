import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createFilterGroup, formatSignature, serializeFilterGroup } from '@umstack/core'
import { browserFormData, installMediaFakes, namedPicture } from '../../../core/test-support/media-fakes.js'
import registerSource from '../register.ts?raw'
import '../register.js'
import { FIELDS_WITHOUT_ERROR_TEXT, FIELDS_WITHOUT_REQUIRED, NOT_FORM_FIELDS } from './html-form-exceptions.js'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
})

/** Object addresses, a picture and a canvas, which jsdom does not have. */
function fakeMedia() {
  const fakes = installMediaFakes()
  onTestFinished(() => fakes.restore())
  fakes.publish('/photo.png', namedPicture(4, 2))
  fakes.loadPictures()
}

interface FieldScenario {
  tag: string
  /** Markup inside a plain `<form>` with a starting value. */
  markup: string
  expectedInitial: Record<string, string | string[]>
  /** Change the field the way a user or a script does. */
  edit?: (field: HTMLElement) => void
  expectedAfterEdit?: Record<string, string | string[]>
  /** Markup of an empty required field, which must block the form. */
  requiredEmptyMarkup?: string
  /** Markup with an error text from the server. */
  errorMarkup?: string
  expectedErrorText?: string
  disabledMarkup: string
}

type ValueElement = HTMLElement & { value: unknown, selectedKeys: Iterable<string> }

function readFormData(form: HTMLFormElement, submitter?: HTMLElement | null): Record<string, string | string[]> {
  const data = browserFormData(form, submitter)
  const grouped = new Map<string, string[]>()
  for (const [key, raw] of data.entries()) {
    const value = typeof raw === 'string' ? raw : raw.name
    const list = grouped.get(key)
    if (list) list.push(value)
    else grouped.set(key, [value])
  }
  const result: Record<string, string | string[]> = {}
  for (const [key, values] of grouped) {
    result[key] = values.length === 1 ? values[0]! : values
  }
  return result
}

function mountForm(innerHtml: string): HTMLFormElement {
  const form = document.createElement('form')
  form.innerHTML = innerHtml
  document.body.append(form)
  return form
}

function setNativeValue(control: HTMLInputElement | HTMLTextAreaElement, value: string) {
  control.value = value
  control.dispatchEvent(new Event('input', { bubbles: true }))
  control.dispatchEvent(new Event('change', { bubbles: true }))
}

const typedSignature = formatSignature({ kind: 'typed', name: 'Олена Коваль' })

const filterText = (value: string) => serializeFilterGroup(createFilterGroup('and', [
  { id: 'rule-1', kind: 'rule', field: 'title', operator: 'contains', value },
], 'group-1'))

const fieldScenarios: FieldScenario[] = [
  {
    tag: 'um-input',
    markup: '<um-input name="fullName" label="ПІБ" value="Олена Коваль"></um-input>',
    expectedInitial: { fullName: 'Олена Коваль' },
    edit(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input')!, 'Тарас Шевченко')
    },
    expectedAfterEdit: { fullName: 'Тарас Шевченко' },
    requiredEmptyMarkup: '<um-input name="fullName" label="ПІБ" required></um-input>',
    errorMarkup: '<um-input name="fullName" label="ПІБ" validation-state="invalid" error-message="Вкажіть імʼя"></um-input>',
    expectedErrorText: 'Вкажіть імʼя',
    disabledMarkup: '<um-input name="fullName" value="Олена" disabled></um-input>',
  },
  {
    tag: 'um-textarea',
    markup: '<um-textarea name="notes" label="Примітка" value="Початковий текст"></um-textarea>',
    expectedInitial: { notes: 'Початковий текст' },
    edit(form) {
      setNativeValue(form.querySelector<HTMLTextAreaElement>('textarea')!, 'Оновлена примітка')
    },
    expectedAfterEdit: { notes: 'Оновлена примітка' },
    requiredEmptyMarkup: '<um-textarea name="notes" label="Примітка" required></um-textarea>',
    errorMarkup: '<um-textarea name="notes" label="Примітка" error-message="Заповніть примітку"></um-textarea>',
    expectedErrorText: 'Заповніть примітку',
    disabledMarkup: '<um-textarea name="notes" value="Приховано" disabled></um-textarea>',
  },
  {
    tag: 'um-select',
    markup: `<um-select name="faculty" label="Факультет" value="cs" options='[{"value":"cs","label":"Інформатика"},{"value":"math","label":"Математика"}]'></um-select>`,
    expectedInitial: { faculty: 'cs' },
    edit(form) {
      const select = form.querySelector<HTMLSelectElement>('select')!
      select.value = 'math'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    },
    expectedAfterEdit: { faculty: 'math' },
    requiredEmptyMarkup: `<um-select name="faculty" label="Факультет" placeholder="Оберіть" required options='[{"value":"cs","label":"Інформатика"}]'></um-select>`,
    errorMarkup: `<um-select name="faculty" label="Факультет" error-message="Оберіть факультет" options='[{"value":"cs","label":"Інформатика"}]'></um-select>`,
    expectedErrorText: 'Оберіть факультет',
    disabledMarkup: `<um-select name="faculty" value="cs" disabled options='[{"value":"cs","label":"Інформатика"}]'></um-select>`,
  },
  {
    tag: 'um-checkbox',
    markup: '<um-checkbox name="consent" value="accepted" checked>Погоджуюсь</um-checkbox>',
    expectedInitial: { consent: 'accepted' },
    edit(form) {
      const input = form.querySelector<HTMLInputElement>('input[type="checkbox"]')!
      input.click()
    },
    expectedAfterEdit: {},
    requiredEmptyMarkup: '<um-checkbox name="consent" value="accepted" required>Погоджуюсь</um-checkbox>',
    disabledMarkup: '<um-checkbox name="consent" value="accepted" checked disabled>Погоджуюсь</um-checkbox>',
  },
  {
    tag: 'um-checkbox-group',
    markup: `<um-checkbox-group name="channels" label="Канали" default-value='["email"]'><um-checkbox value="email">Email</um-checkbox><um-checkbox value="sms">SMS</um-checkbox></um-checkbox-group>`,
    expectedInitial: { channels: 'email' },
    edit(form) {
      const boxes = form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      boxes[1]!.click()
    },
    expectedAfterEdit: { channels: ['email', 'sms'] },
    requiredEmptyMarkup: `<um-checkbox-group name="channels" label="Канали" required><um-checkbox value="email">Email</um-checkbox></um-checkbox-group>`,
    errorMarkup: `<um-checkbox-group name="channels" label="Канали" validation-state="invalid" error-message="Оберіть хоча б один канал"><um-checkbox value="email">Email</um-checkbox></um-checkbox-group>`,
    expectedErrorText: 'Оберіть хоча б один канал',
    disabledMarkup: `<um-checkbox-group name="channels" default-value='["email"]' disabled><um-checkbox value="email">Email</um-checkbox></um-checkbox-group>`,
  },
  {
    tag: 'um-radio-group',
    markup: `<um-radio-group name="plan" label="Тариф" value="pro"><um-radio value="basic">Базовий</um-radio><um-radio value="pro">Про</um-radio></um-radio-group>`,
    expectedInitial: { plan: 'pro' },
    edit(form) {
      const radios = form.querySelectorAll<HTMLInputElement>('input[type="radio"]')
      radios[0]!.click()
    },
    expectedAfterEdit: { plan: 'basic' },
    requiredEmptyMarkup: `<um-radio-group name="plan" label="Тариф" required><um-radio value="basic">Базовий</um-radio><um-radio value="pro">Про</um-radio></um-radio-group>`,
    disabledMarkup: `<um-radio-group name="plan" value="pro" disabled><um-radio value="pro">Про</um-radio></um-radio-group>`,
  },
  {
    tag: 'um-radio',
    markup: '<um-radio name="delivery" value="courier" checked>Курʼєр</um-radio>',
    expectedInitial: { delivery: 'courier' },
    edit(field) {
      field.querySelector<HTMLInputElement>('input')!.checked = false
    },
    expectedAfterEdit: {},
    requiredEmptyMarkup: '<um-radio name="delivery" value="courier" required>Курʼєр</um-radio>',
    disabledMarkup: '<um-radio name="delivery" value="courier" checked disabled>Курʼєр</um-radio>',
  },
  {
    tag: 'um-switch',
    markup: '<um-switch name="notifications" value="yes" checked>Сповіщення</um-switch>',
    expectedInitial: { notifications: 'yes' },
    edit(form) {
      form.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click()
    },
    expectedAfterEdit: {},
    requiredEmptyMarkup: '<um-switch name="notifications" required>Сповіщення</um-switch>',
    disabledMarkup: '<um-switch name="notifications" value="yes" checked disabled>Сповіщення</um-switch>',
  },
  {
    tag: 'um-slider',
    markup: '<um-slider name="volume" label="Гучність" min="0" max="100" value="40"></um-slider>',
    expectedInitial: { volume: '40' },
    edit(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input[type="range"]')!, '75')
    },
    expectedAfterEdit: { volume: '75' },
    disabledMarkup: '<um-slider name="volume" value="40" disabled></um-slider>',
  },
  {
    tag: 'um-editable-text',
    markup: '<um-editable-text name="course" label="Курс" default-value="Алгебра"></um-editable-text>',
    expectedInitial: { course: 'Алгебра' },
    edit(form) {
      form.querySelector<HTMLElement>('.editable-text-display')!.click()
      setNativeValue(form.querySelector<HTMLInputElement>('.editable-text-input')!, 'Геометрія')
      form.querySelector<HTMLElement>('.editable-text-save')!.click()
    },
    expectedAfterEdit: { course: 'Геометрія' },
    requiredEmptyMarkup: '<um-editable-text name="course" label="Курс" required></um-editable-text>',
    errorMarkup: '<um-editable-text name="course" label="Курс" error-message="Такий курс уже є."></um-editable-text>',
    expectedErrorText: 'Такий курс уже є.',
    disabledMarkup: '<um-editable-text name="course" default-value="Алгебра" disabled></um-editable-text>',
  },
  {
    tag: 'um-range-slider',
    markup: '<um-range-slider start-name="from" end-name="to" label="Ціна" default-value="[20,80]"></um-range-slider>',
    expectedInitial: { from: '20', to: '80' },
    edit(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input[type="range"]')!, '35')
    },
    expectedAfterEdit: { from: '35', to: '80' },
    disabledMarkup: '<um-range-slider start-name="from" end-name="to" disabled></um-range-slider>',
  },
  {
    tag: 'um-number-input',
    markup: '<um-number-input name="credits" label="Кредити" min="1" max="30" value="6"></um-number-input>',
    expectedInitial: { credits: '6' },
    edit(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input')!, '12')
    },
    expectedAfterEdit: { credits: '12' },
    requiredEmptyMarkup: '<um-number-input name="credits" label="Кредити" required></um-number-input>',
    errorMarkup: '<um-number-input name="credits" label="Кредити" error-message="Невірна кількість кредитів"></um-number-input>',
    expectedErrorText: 'Невірна кількість кредитів',
    disabledMarkup: '<um-number-input name="credits" value="6" disabled></um-number-input>',
  },
  {
    tag: 'um-search-input',
    markup: '<um-search-input name="query" label="Пошук" value="Київ"></um-search-input>',
    expectedInitial: { query: 'Київ' },
    edit(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input')!, 'Львів')
    },
    expectedAfterEdit: { query: 'Львів' },
    requiredEmptyMarkup: '<um-search-input name="query" label="Пошук" required></um-search-input>',
    errorMarkup: '<um-search-input name="query" label="Пошук" error-message="Введіть пошуковий запит"></um-search-input>',
    expectedErrorText: 'Введіть пошуковий запит',
    disabledMarkup: '<um-search-input name="query" value="Київ" disabled></um-search-input>',
  },
  {
    tag: 'um-date-input',
    markup: '<um-date-input name="startDate" label="Дата початку" default-value="2026-09-01"></um-date-input>',
    expectedInitial: { startDate: '2026-09-01' },
    edit(field) {
      (field as ValueElement).value = '2026-10-15'
    },
    expectedAfterEdit: { startDate: '2026-10-15' },
    requiredEmptyMarkup: '<um-date-input name="startDate" label="Дата початку" required></um-date-input>',
    errorMarkup: '<um-date-input name="startDate" label="Дата початку" validation-state="invalid" error-message="Некоректна дата"></um-date-input>',
    expectedErrorText: 'Некоректна дата',
    disabledMarkup: '<um-date-input name="startDate" default-value="2026-09-01" disabled></um-date-input>',
  },
  {
    tag: 'um-date-picker',
    markup: '<um-date-picker name="examDate" label="Дата іспиту" default-value="2026-12-25"></um-date-picker>',
    expectedInitial: { examDate: '2026-12-25' },
    edit(field) {
      field.setAttribute('value', '2027-01-20')
    },
    expectedAfterEdit: { examDate: '2027-01-20' },
    requiredEmptyMarkup: '<um-date-picker name="examDate" label="Дата іспиту" required></um-date-picker>',
    errorMarkup: '<um-date-picker name="examDate" label="Дата іспиту" validation-state="invalid" error-message="Оберіть дату іспиту"></um-date-picker>',
    expectedErrorText: 'Оберіть дату іспиту',
    disabledMarkup: '<um-date-picker name="examDate" default-value="2026-12-25" disabled></um-date-picker>',
  },
  {
    tag: 'um-autocomplete',
    markup: `<um-autocomplete name="city" label="Місто" default-value="kyiv" items='[{"value":"kyiv","label":"Київ"},{"value":"lviv","label":"Львів"}]'></um-autocomplete>`,
    expectedInitial: { city: 'kyiv' },
    edit(field) {
      (field as ValueElement).value = 'lviv'
    },
    expectedAfterEdit: { city: 'lviv' },
    requiredEmptyMarkup: `<um-autocomplete name="city" label="Місто" required items='[{"value":"kyiv","label":"Київ"}]'></um-autocomplete>`,
    errorMarkup: `<um-autocomplete name="city" label="Місто" validation-state="invalid" error-message="Оберіть місто" items='[{"value":"kyiv","label":"Київ"}]'></um-autocomplete>`,
    expectedErrorText: 'Оберіть місто',
    disabledMarkup: `<um-autocomplete name="city" default-value="kyiv" disabled items='[{"value":"kyiv","label":"Київ"}]'></um-autocomplete>`,
  },
  {
    tag: 'um-multi-autocomplete',
    markup: `<um-multi-autocomplete name="tags" label="Теги" default-selected-keys='["ts","web"]' items='[{"value":"ts","label":"TypeScript"},{"value":"web","label":"Web"}]'></um-multi-autocomplete>`,
    expectedInitial: { tags: ['ts', 'web'] },
    edit(field) {
      (field as ValueElement).value = ['web']
    },
    expectedAfterEdit: { tags: 'web' },
    requiredEmptyMarkup: `<um-multi-autocomplete name="tags" label="Теги" required items='[{"value":"ts","label":"TypeScript"}]'></um-multi-autocomplete>`,
    errorMarkup: `<um-multi-autocomplete name="tags" label="Теги" validation-state="invalid" error-message="Оберіть тег" items='[{"value":"ts","label":"TypeScript"}]'></um-multi-autocomplete>`,
    expectedErrorText: 'Оберіть тег',
    disabledMarkup: `<um-multi-autocomplete name="tags" default-selected-keys='["ts"]' disabled items='[{"value":"ts","label":"TypeScript"}]'></um-multi-autocomplete>`,
  },
  {
    tag: 'um-color-picker',
    markup: '<um-color-picker name="brandColor" label="Колір" default-value="#2563eb"></um-color-picker>',
    expectedInitial: { brandColor: '#2563eb' },
    edit(field) {
      (field as ValueElement).value = '#dc2626'
    },
    expectedAfterEdit: { brandColor: '#dc2626' },
    requiredEmptyMarkup: '<um-color-picker name="brandColor" label="Колір" required></um-color-picker>',
    errorMarkup: '<um-color-picker name="brandColor" label="Колір" error-message="Невірний HEX-колір"></um-color-picker>',
    expectedErrorText: 'Невірний HEX-колір',
    disabledMarkup: '<um-color-picker name="brandColor" default-value="#2563eb" disabled></um-color-picker>',
  },
  {
    tag: 'um-masked-input',
    markup: '<um-masked-input name="card" label="Код" mask="##-##" default-value="1234"></um-masked-input>',
    expectedInitial: { card: '1234' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input')!, '98-76')
    },
    expectedAfterEdit: { card: '9876' },
    requiredEmptyMarkup: '<um-masked-input name="card" label="Код" mask="##-##" required></um-masked-input>',
    errorMarkup: '<um-masked-input name="card" label="Код" mask="##-##" error-message="Введіть повний код"></um-masked-input>',
    expectedErrorText: 'Введіть повний код',
    disabledMarkup: '<um-masked-input name="card" mask="##-##" default-value="1234" disabled></um-masked-input>',
  },
  {
    tag: 'um-phone-field',
    markup: '<um-phone-field name="phone" label="Телефон" default-country="UA" default-value="+380671234567"></um-phone-field>',
    expectedInitial: { phone: '+380671234567' },
    edit(field) {
      (field as ValueElement).value = '+380501112233'
    },
    expectedAfterEdit: { phone: '+380501112233' },
    requiredEmptyMarkup: '<um-phone-field name="phone" label="Телефон" default-country="UA" required></um-phone-field>',
    errorMarkup: '<um-phone-field name="phone" label="Телефон" default-country="UA" error-message="Невірний номер телефону"></um-phone-field>',
    expectedErrorText: 'Невірний номер телефону',
    disabledMarkup: '<um-phone-field name="phone" default-country="UA" default-value="+380671234567" disabled></um-phone-field>',
  },
  {
    tag: 'um-money-field',
    markup: '<um-money-field name="amount" currency-name="currency" label="Сума" currency="UAH" default-value="1250.50"></um-money-field>',
    expectedInitial: { amount: '1250.50', currency: 'UAH' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input')!, '99.90')
    },
    expectedAfterEdit: { amount: '99.90', currency: 'UAH' },
    requiredEmptyMarkup: '<um-money-field name="amount" label="Сума" currency="UAH" required></um-money-field>',
    errorMarkup: '<um-money-field name="amount" label="Сума" currency="UAH" error-message="Вкажіть коректну суму"></um-money-field>',
    expectedErrorText: 'Вкажіть коректну суму',
    disabledMarkup: '<um-money-field name="amount" currency-name="currency" currency="UAH" default-value="1250.50" disabled></um-money-field>',
  },
  {
    tag: 'um-signature-pad',
    markup: '<um-signature-pad name="signature" label="Підпис"></um-signature-pad>',
    expectedInitial: { signature: '' },
    edit(field) {
      (field as ValueElement).value = typedSignature
    },
    expectedAfterEdit: { signature: typedSignature },
    requiredEmptyMarkup: '<um-signature-pad name="signature" label="Підпис" required></um-signature-pad>',
    errorMarkup: '<um-signature-pad name="signature" label="Підпис" error-message="Потрібен підпис"></um-signature-pad>',
    expectedErrorText: 'Потрібен підпис',
    disabledMarkup: '<um-signature-pad name="signature" disabled></um-signature-pad>',
  },
  {
    tag: 'um-tree-select',
    markup: `<um-tree-select name="dept" label="Підрозділ" default-selected-keys='["fe"]' items='[{"value":"eng","label":"Інженерія","children":[{"value":"fe","label":"Фронтенд"}]}]'></um-tree-select>`,
    expectedInitial: { dept: 'fe' },
    edit(field) {
      (field as ValueElement).selectedKeys = ['eng']
    },
    expectedAfterEdit: { dept: 'eng' },
    requiredEmptyMarkup: `<um-tree-select name="dept" label="Підрозділ" required items='[{"value":"eng","label":"Інженерія"}]'></um-tree-select>`,
    errorMarkup: `<um-tree-select name="dept" label="Підрозділ" error-message="Оберіть підрозділ" items='[{"value":"eng","label":"Інженерія"}]'></um-tree-select>`,
    expectedErrorText: 'Оберіть підрозділ',
    disabledMarkup: `<um-tree-select name="dept" default-selected-keys='["fe"]' disabled items='[{"value":"fe","label":"Фронтенд"}]'></um-tree-select>`,
  },
  {
    tag: 'um-rich-select',
    markup: `<um-rich-select name="teacher" label="Викладач" default-selected-keys='["olena"]' options='[{"value":"olena","label":"Олена"},{"value":"taras","label":"Тарас"}]'></um-rich-select>`,
    expectedInitial: { teacher: 'olena' },
    edit(field) {
      (field as ValueElement).selectedKeys = ['taras']
    },
    expectedAfterEdit: { teacher: 'taras' },
    requiredEmptyMarkup: `<um-rich-select name="teacher" label="Викладач" required options='[{"value":"olena","label":"Олена"}]'></um-rich-select>`,
    errorMarkup: `<um-rich-select name="teacher" label="Викладач" error-message="Оберіть викладача" options='[{"value":"olena","label":"Олена"}]'></um-rich-select>`,
    expectedErrorText: 'Оберіть викладача',
    disabledMarkup: `<um-rich-select name="teacher" default-selected-keys='["olena"]' disabled options='[{"value":"olena","label":"Олена"}]'></um-rich-select>`,
  },
  {
    tag: 'um-country-picker',
    markup: '<um-country-picker name="country" label="Країна" default-value="UA"></um-country-picker>',
    expectedInitial: { country: 'UA' },
    edit(field) {
      (field as ValueElement).value = 'PL'
    },
    expectedAfterEdit: { country: 'PL' },
    requiredEmptyMarkup: '<um-country-picker name="country" label="Країна" required></um-country-picker>',
    errorMarkup: '<um-country-picker name="country" label="Країна" error-message="Оберіть країну"></um-country-picker>',
    expectedErrorText: 'Оберіть країну',
    disabledMarkup: '<um-country-picker name="country" label="Країна" default-value="UA" disabled></um-country-picker>',
  },
  {
    tag: 'um-currency-picker',
    markup: '<um-currency-picker name="currency" label="Валюта" default-value="UAH"></um-currency-picker>',
    expectedInitial: { currency: 'UAH' },
    edit(field) {
      (field as ValueElement).value = 'EUR'
    },
    expectedAfterEdit: { currency: 'EUR' },
    requiredEmptyMarkup: '<um-currency-picker name="currency" label="Валюта" required></um-currency-picker>',
    errorMarkup: '<um-currency-picker name="currency" label="Валюта" error-message="Оберіть валюту"></um-currency-picker>',
    expectedErrorText: 'Оберіть валюту',
    disabledMarkup: '<um-currency-picker name="currency" label="Валюта" default-value="UAH" disabled></um-currency-picker>',
  },
  {
    tag: 'um-language-picker',
    markup: '<um-language-picker name="language" label="Мова" default-value="uk"></um-language-picker>',
    expectedInitial: { language: 'uk' },
    edit(field) {
      (field as ValueElement).value = 'pl'
    },
    expectedAfterEdit: { language: 'pl' },
    requiredEmptyMarkup: '<um-language-picker name="language" label="Мова" required></um-language-picker>',
    errorMarkup: '<um-language-picker name="language" label="Мова" error-message="Оберіть мову"></um-language-picker>',
    expectedErrorText: 'Оберіть мову',
    disabledMarkup: '<um-language-picker name="language" label="Мова" default-value="uk" disabled></um-language-picker>',
  },
  {
    tag: 'um-time-zone-picker',
    markup: '<um-time-zone-picker name="zone" label="Часовий пояс" default-value="Europe/Kyiv"></um-time-zone-picker>',
    expectedInitial: { zone: 'Europe/Kyiv' },
    edit(field) {
      (field as ValueElement).value = 'UTC'
    },
    expectedAfterEdit: { zone: 'UTC' },
    requiredEmptyMarkup: '<um-time-zone-picker name="zone" label="Часовий пояс" required></um-time-zone-picker>',
    errorMarkup: '<um-time-zone-picker name="zone" label="Часовий пояс" error-message="Оберіть часовий пояс"></um-time-zone-picker>',
    expectedErrorText: 'Оберіть часовий пояс',
    disabledMarkup: '<um-time-zone-picker name="zone" label="Часовий пояс" default-value="Europe/Kyiv" disabled></um-time-zone-picker>',
  },
  {
    tag: 'um-emoji-picker',
    markup: '<um-emoji-picker name="emoji" label="Реакція" default-value="🚀"></um-emoji-picker>',
    expectedInitial: { emoji: '🚀' },
    edit(field) {
      (field as ValueElement).value = '🎉'
    },
    expectedAfterEdit: { emoji: '🎉' },
    requiredEmptyMarkup: '<um-emoji-picker name="emoji" label="Реакція" required></um-emoji-picker>',
    errorMarkup: '<um-emoji-picker name="emoji" label="Реакція" error-message="Оберіть емодзі"></um-emoji-picker>',
    expectedErrorText: 'Оберіть емодзі',
    disabledMarkup: '<um-emoji-picker name="emoji" label="Реакція" default-value="🚀" disabled></um-emoji-picker>',
  },
  {
    tag: 'um-mention-field',
    markup: `<um-mention-field name="comment" mentions-name="people" label="Коментар" default-value="Готово" items='[{"value":"olena","label":"Олена Коваль"}]'></um-mention-field>`,
    expectedInitial: { comment: 'Готово', people: '[]' },
    edit(field) {
      setNativeValue(field.querySelector('textarea')!, 'Перевірено')
    },
    expectedAfterEdit: { comment: 'Перевірено', people: '[]' },
    requiredEmptyMarkup: '<um-mention-field name="comment" label="Коментар" required></um-mention-field>',
    errorMarkup: '<um-mention-field name="comment" label="Коментар" error-message="Напишіть коментар"></um-mention-field>',
    expectedErrorText: 'Напишіть коментар',
    disabledMarkup: '<um-mention-field name="comment" mentions-name="people" label="Коментар" default-value="Готово" disabled></um-mention-field>',
  },
  {
    tag: 'um-filter-builder',
    markup: `<um-filter-builder name="filters" label="Фільтри" fields='[{"name":"title","label":"Назва","type":"text"}]' default-value='${filterText('алгебра')}'></um-filter-builder>`,
    expectedInitial: { filters: filterText('алгебра') },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input[type="text"]:not([aria-hidden])')!, 'логіка')
    },
    expectedAfterEdit: { filters: filterText('логіка') },
    requiredEmptyMarkup: `<um-filter-builder name="filters" label="Фільтри" required fields='[{"name":"title","label":"Назва","type":"text"}]'></um-filter-builder>`,
    errorMarkup: `<um-filter-builder name="filters" label="Фільтри" error-message="Додайте умову" fields='[{"name":"title","label":"Назва","type":"text"}]'></um-filter-builder>`,
    expectedErrorText: 'Додайте умову',
    disabledMarkup: `<um-filter-builder name="filters" label="Фільтри" disabled fields='[{"name":"title","label":"Назва","type":"text"}]' default-value='${filterText('алгебра')}'></um-filter-builder>`,
  },
  {
    tag: 'um-transfer-list',
    markup: `<um-transfer-list name="roles" label="Ролі" default-value='["editor"]' items='[{"value":"viewer","label":"Читач"},{"value":"editor","label":"Редактор"}]'></um-transfer-list>`,
    expectedInitial: { roles: 'editor' },
    edit(field) {
      (field as ValueElement).value = ['viewer']
    },
    expectedAfterEdit: { roles: 'viewer' },
    requiredEmptyMarkup: `<um-transfer-list name="roles" label="Ролі" required items='[{"value":"viewer","label":"Читач"}]'></um-transfer-list>`,
    errorMarkup: `<um-transfer-list name="roles" label="Ролі" error-message="Оберіть принаймні одну роль" items='[{"value":"viewer","label":"Читач"}]'></um-transfer-list>`,
    expectedErrorText: 'Оберіть принаймні одну роль',
    disabledMarkup: `<um-transfer-list name="roles" default-value='["editor"]' disabled items='[{"value":"editor","label":"Редактор"}]'></um-transfer-list>`,
  },
  {
    tag: 'um-input-otp',
    markup: '<um-input-otp name="code" length="4" value="12"></um-input-otp>',
    expectedInitial: { code: '12' },
    edit(field) {
      setNativeValue(field.querySelectorAll<HTMLInputElement>('.input-otp-cell')[2]!, '3')
    },
    expectedAfterEdit: { code: '123' },
    disabledMarkup: '<um-input-otp name="code" length="4" value="1234" disabled></um-input-otp>',
  },
  {
    tag: 'um-natural-date-input',
    markup: '<um-natural-date-input name="due" label="Термін" locale="uk-UA" default-value="2026-12-31"></um-natural-date-input>',
    expectedInitial: { due: '2026-12-31' },
    edit(field) {
      (field as ValueElement).value = '2027-01-15'
    },
    expectedAfterEdit: { due: '2027-01-15' },
    requiredEmptyMarkup: '<um-natural-date-input name="due" label="Термін" required></um-natural-date-input>',
    errorMarkup: '<um-natural-date-input name="due" label="Термін" error-message="Вкажіть дату"></um-natural-date-input>',
    expectedErrorText: 'Вкажіть дату',
    disabledMarkup: '<um-natural-date-input name="due" default-value="2026-12-31" disabled></um-natural-date-input>',
  },
  {
    tag: 'um-duration-field',
    markup: '<um-duration-field name="field" label="Тривалість" default-value="PT1H30M"></um-duration-field>',
    expectedInitial: { field: 'PT1H30M' },
    edit(field) {
      (field as ValueElement).value = 'PT2H'
    },
    expectedAfterEdit: { field: 'PT2H' },
    requiredEmptyMarkup: '<um-duration-field name="field" label="Тривалість" required></um-duration-field>',
    errorMarkup: '<um-duration-field name="field" label="Тривалість" error-message="Вкажіть тривалість"></um-duration-field>',
    expectedErrorText: 'Вкажіть тривалість',
    disabledMarkup: '<um-duration-field name="field" default-value="PT1H30M" disabled></um-duration-field>',
  },
  {
    tag: 'um-month-picker',
    markup: '<um-month-picker name="field" label="Місяць" default-value="2026-09"></um-month-picker>',
    expectedInitial: { field: '2026-09' },
    edit(field) {
      (field as ValueElement).value = '2027-02'
    },
    expectedAfterEdit: { field: '2027-02' },
    requiredEmptyMarkup: '<um-month-picker name="field" label="Місяць" required></um-month-picker>',
    errorMarkup: '<um-month-picker name="field" label="Місяць" error-message="Оберіть місяць"></um-month-picker>',
    expectedErrorText: 'Оберіть місяць',
    disabledMarkup: '<um-month-picker name="field" default-value="2026-09" disabled></um-month-picker>',
  },
  {
    tag: 'um-week-picker',
    markup: '<um-week-picker name="field" label="Тиждень" default-value="2026-W36"></um-week-picker>',
    expectedInitial: { field: '2026-W36' },
    edit(field) {
      (field as ValueElement).value = '2026-W40'
    },
    expectedAfterEdit: { field: '2026-W40' },
    requiredEmptyMarkup: '<um-week-picker name="field" label="Тиждень" required></um-week-picker>',
    errorMarkup: '<um-week-picker name="field" label="Тиждень" error-message="Оберіть тиждень"></um-week-picker>',
    expectedErrorText: 'Оберіть тиждень',
    disabledMarkup: '<um-week-picker name="field" default-value="2026-W36" disabled></um-week-picker>',
  },
  {
    tag: 'um-repeat-rule',
    markup: '<um-repeat-rule name="field" label="Повторення" default-value="FREQ=WEEKLY;BYDAY=MO"></um-repeat-rule>',
    expectedInitial: { field: 'FREQ=WEEKLY;BYDAY=MO' },
    edit(field) {
      (field as ValueElement).value = 'FREQ=DAILY'
    },
    expectedAfterEdit: { field: 'FREQ=DAILY' },
    requiredEmptyMarkup: '<um-repeat-rule name="field" label="Повторення" required></um-repeat-rule>',
    errorMarkup: '<um-repeat-rule name="field" label="Повторення" error-message="Вкажіть повторення"></um-repeat-rule>',
    expectedErrorText: 'Вкажіть повторення',
    disabledMarkup: '<um-repeat-rule name="field" default-value="FREQ=WEEKLY;BYDAY=MO" disabled></um-repeat-rule>',
  },
  {
    tag: 'um-working-hours',
    markup: `<um-working-hours name="hours" label="Графік" default-value='{"mon":{"closed":false,"shifts":[{"start":"09:00","end":"17:00"}]},"tue":{"closed":true,"shifts":[]},"wed":{"closed":true,"shifts":[]},"thu":{"closed":true,"shifts":[]},"fri":{"closed":true,"shifts":[]},"sat":{"closed":true,"shifts":[]},"sun":{"closed":true,"shifts":[]}}'></um-working-hours>`,
    expectedInitial: { hours: '{"mon":{"closed":false,"shifts":[{"start":"09:00","end":"17:00"}]},"tue":{"closed":true,"shifts":[]},"wed":{"closed":true,"shifts":[]},"thu":{"closed":true,"shifts":[]},"fri":{"closed":true,"shifts":[]},"sat":{"closed":true,"shifts":[]},"sun":{"closed":true,"shifts":[]}}' },
    edit(field) {
      (field as ValueElement).value = JSON.parse('{"mon":{"closed":false,"shifts":[{"start":"09:00","end":"18:00"}]},"tue":{"closed":true,"shifts":[]},"wed":{"closed":true,"shifts":[]},"thu":{"closed":true,"shifts":[]},"fri":{"closed":true,"shifts":[]},"sat":{"closed":true,"shifts":[]},"sun":{"closed":true,"shifts":[]}}')
    },
    expectedAfterEdit: { hours: '{"mon":{"closed":false,"shifts":[{"start":"09:00","end":"18:00"}]},"tue":{"closed":true,"shifts":[]},"wed":{"closed":true,"shifts":[]},"thu":{"closed":true,"shifts":[]},"fri":{"closed":true,"shifts":[]},"sat":{"closed":true,"shifts":[]},"sun":{"closed":true,"shifts":[]}}' },
    requiredEmptyMarkup: `<um-working-hours name="hours" label="Графік" required default-value='{"mon":{"closed":true,"shifts":[]},"tue":{"closed":true,"shifts":[]},"wed":{"closed":true,"shifts":[]},"thu":{"closed":true,"shifts":[]},"fri":{"closed":true,"shifts":[]},"sat":{"closed":true,"shifts":[]},"sun":{"closed":true,"shifts":[]}}'></um-working-hours>`,
    errorMarkup: '<um-working-hours name="hours" label="Графік" error-message="Вкажіть години"></um-working-hours>',
    expectedErrorText: 'Вкажіть години',
    disabledMarkup: '<um-working-hours name="hours" disabled></um-working-hours>',
  },
  {
    tag: 'um-image-compare',
    markup: '<um-image-compare name="split" before-src="/before.jpg" before-alt="До" after-src="/after.jpg" after-alt="Після" default-position="40"></um-image-compare>',
    expectedInitial: { split: '40' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input[type="range"]')!, '70')
    },
    expectedAfterEdit: { split: '70' },
    disabledMarkup: '<um-image-compare name="split" before-src="/before.jpg" before-alt="До" after-src="/after.jpg" after-alt="Після" default-position="40" disabled></um-image-compare>',
  },
  {
    tag: 'um-seat-map',
    markup: `<um-seat-map name="seat" label="Зала" default-selected-ids='["A1"]' items='[{"id":"A1","label":"A1","x":0,"y":0},{"id":"A2","label":"A2","x":1,"y":0}]'></um-seat-map>`,
    expectedInitial: { seat: 'A1' },
    edit(field) {
      field.querySelector<HTMLButtonElement>('[data-seat-id="A2"]')!.click()
    },
    expectedAfterEdit: { seat: ['A1', 'A2'] },
    requiredEmptyMarkup: `<um-seat-map name="seat" label="Зала" required items='[{"id":"A1","label":"A1","x":0,"y":0},{"id":"A2","label":"A2","x":1,"y":0}]'></um-seat-map>`,
    errorMarkup: `<um-seat-map name="seat" label="Зала" error-message="Оберіть місце" items='[{"id":"A1","label":"A1","x":0,"y":0},{"id":"A2","label":"A2","x":1,"y":0}]'></um-seat-map>`,
    expectedErrorText: 'Оберіть місце',
    disabledMarkup: `<um-seat-map name="seat" default-selected-ids='["A1"]' disabled items='[{"id":"A1","label":"A1","x":0,"y":0},{"id":"A2","label":"A2","x":1,"y":0}]'></um-seat-map>`,
  },
  {
    tag: 'um-tag-input',
    markup: `<um-tag-input name="emails" label="Адреси" default-value='["a@edu.ua"]'></um-tag-input>`,
    expectedInitial: { emails: 'a@edu.ua' },
    edit(field) {
      (field as ValueElement).value = ['a@edu.ua', 'b@edu.ua']
    },
    expectedAfterEdit: { emails: ['a@edu.ua', 'b@edu.ua'] },
    requiredEmptyMarkup: '<um-tag-input name="emails" label="Адреси" required></um-tag-input>',
    errorMarkup: '<um-tag-input name="emails" label="Адреси" error-message="Перевірте поле"></um-tag-input>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-tag-input name="emails" label="Адреси" default-value='["a@edu.ua"]' disabled></um-tag-input>`,
  },
  {
    tag: 'um-repeatable-rows',
    markup: `<um-repeatable-rows name="team" label="Учасники" fields='[{"name":"title","label":"Назва","required":true}]' default-value='[{"title":"Перший"}]'></um-repeatable-rows>`,
    expectedInitial: { 'team[0].title': 'Перший' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input')!, 'Другий')
    },
    expectedAfterEdit: { 'team[0].title': 'Другий' },
    requiredEmptyMarkup: `<um-repeatable-rows name="team" label="Учасники" fields='[{"name":"title","label":"Назва","required":true}]' required></um-repeatable-rows>`,
    errorMarkup: `<um-repeatable-rows name="team" label="Учасники" fields='[{"name":"title","label":"Назва","required":true}]' error-message="Перевірте поле"></um-repeatable-rows>`,
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-repeatable-rows name="team" label="Учасники" fields='[{"name":"title","label":"Назва","required":true}]' default-value='[{"title":"Перший"}]' disabled></um-repeatable-rows>`,
  },
  {
    tag: 'um-cascading-select',
    markup: `<um-cascading-select name="unit" label="Підрозділ" levels='[{"id":"faculty","label":"Факультет","options":[{"value":"cs","label":"Інформатика","children":[{"value":"ai","label":"ШІ"}]},{"value":"law","label":"Право","children":[{"value":"civil","label":"Цивільне право"}]}]},{"id":"department","label":"Кафедра"}]' default-value='["cs","ai"]'></um-cascading-select>`,
    expectedInitial: { 'unit[faculty]': 'cs', 'unit[department]': 'ai' },
    edit(field) {
      const faculty = field.querySelector('select')!
      faculty.value = 'law'
      faculty.dispatchEvent(new Event('change', { bubbles: true }))
    },
    expectedAfterEdit: { 'unit[faculty]': 'law', 'unit[department]': '' },
    requiredEmptyMarkup: `<um-cascading-select name="unit" label="Підрозділ" levels='[{"id":"faculty","label":"Факультет","options":[{"value":"cs","label":"Інформатика","children":[{"value":"ai","label":"ШІ"}]},{"value":"law","label":"Право","children":[{"value":"civil","label":"Цивільне право"}]}]},{"id":"department","label":"Кафедра"}]' required></um-cascading-select>`,
    errorMarkup: `<um-cascading-select name="unit" label="Підрозділ" levels='[{"id":"faculty","label":"Факультет","options":[{"value":"cs","label":"Інформатика","children":[{"value":"ai","label":"ШІ"}]},{"value":"law","label":"Право","children":[{"value":"civil","label":"Цивільне право"}]}]},{"id":"department","label":"Кафедра"}]' error-message="Перевірте поле"></um-cascading-select>`,
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-cascading-select name="unit" levels='[{"id":"faculty","label":"Факультет","options":[{"value":"cs","label":"Інформатика","children":[{"value":"ai","label":"ШІ"}]},{"value":"law","label":"Право","children":[{"value":"civil","label":"Цивільне право"}]}]},{"id":"department","label":"Кафедра"}]' default-value='["cs","ai"]' disabled></um-cascading-select>`,
  },
  {
    tag: 'um-password-field',
    markup: '<um-password-field name="password" label="Пароль" default-value="початковий"></um-password-field>',
    expectedInitial: { password: 'початковий' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input')!, 'новий пароль')
    },
    expectedAfterEdit: { password: 'новий пароль' },
    requiredEmptyMarkup: '<um-password-field name="password" label="Пароль" required></um-password-field>',
    errorMarkup: '<um-password-field name="password" label="Пароль" error-message="Перевірте поле"></um-password-field>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: '<um-password-field name="password" label="Пароль" default-value="початковий" disabled></um-password-field>',
  },
  {
    tag: 'um-choice-cards',
    markup: `<um-choice-cards name="format" label="Формат" options='[{"value":"day","title":"Денна"},{"value":"evening","title":"Вечірня"}]' default-value='["day"]'></um-choice-cards>`,
    expectedInitial: { format: 'day' },
    edit(field) {
      field.querySelector<HTMLInputElement>('input[value="evening"]')!.click()
    },
    expectedAfterEdit: { format: 'evening' },
    requiredEmptyMarkup: `<um-choice-cards name="format" label="Формат" options='[{"value":"day","title":"Денна"},{"value":"evening","title":"Вечірня"}]' required></um-choice-cards>`,
    errorMarkup: `<um-choice-cards name="format" label="Формат" options='[{"value":"day","title":"Денна"},{"value":"evening","title":"Вечірня"}]' error-message="Перевірте поле"></um-choice-cards>`,
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-choice-cards name="format" label="Формат" options='[{"value":"day","title":"Денна"},{"value":"evening","title":"Вечірня"}]' default-value='["day"]' disabled></um-choice-cards>`,
  },
  {
    tag: 'um-survey-grid',
    markup: `<um-survey-grid name="survey" label="Опитування" questions='[{"id":"q1","label":"Зрозуміло?"},{"id":"q2","label":"Корисно?"}]' scale='[{"value":"1","label":"Ні"},{"value":"2","label":"Так"}]' default-value='{"q1":"1","q2":"2"}'></um-survey-grid>`,
    expectedInitial: { 'survey[q1]': '1', 'survey[q2]': '2' },
    edit(field) {
      field.querySelector<HTMLInputElement>('input[value="2"]')!.click()
    },
    expectedAfterEdit: { 'survey[q1]': '2', 'survey[q2]': '2' },
    requiredEmptyMarkup: `<um-survey-grid name="survey" label="Опитування" questions='[{"id":"q1","label":"Зрозуміло?"},{"id":"q2","label":"Корисно?"}]' scale='[{"value":"1","label":"Ні"},{"value":"2","label":"Так"}]' required></um-survey-grid>`,
    errorMarkup: `<um-survey-grid name="survey" label="Опитування" questions='[{"id":"q1","label":"Зрозуміло?"},{"id":"q2","label":"Корисно?"}]' scale='[{"value":"1","label":"Ні"},{"value":"2","label":"Так"}]' error-message="Перевірте поле"></um-survey-grid>`,
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-survey-grid name="survey" label="Опитування" questions='[{"id":"q1","label":"Зрозуміло?"},{"id":"q2","label":"Корисно?"}]' scale='[{"value":"1","label":"Ні"},{"value":"2","label":"Так"}]' default-value='{"q1":"1","q2":"2"}' disabled></um-survey-grid>`,
  },
  {
    tag: 'um-rating',
    markup: '<um-rating name="score" label="Оцінка" default-value="3"></um-rating>',
    expectedInitial: { score: '3' },
    edit(field) {
      field.querySelector<HTMLInputElement>('input[value="5"]')!.click()
    },
    expectedAfterEdit: { score: '5' },
    requiredEmptyMarkup: '<um-rating name="score" label="Оцінка" required></um-rating>',
    errorMarkup: '<um-rating name="score" label="Оцінка" error-message="Перевірте поле"></um-rating>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: '<um-rating name="score" label="Оцінка" default-value="3" disabled></um-rating>',
  },
  {
    tag: 'um-unit-field',
    markup: '<um-unit-field name="area" label="Площа" unit-name="areaUnit" unit="m2" unit-symbol="м²" locale="uk-UA" default-value="12.5"></um-unit-field>',
    expectedInitial: { area: '12.5', areaUnit: 'm2' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('.unit-field-input')!, '48,25')
    },
    expectedAfterEdit: { area: '48.25', areaUnit: 'm2' },
    requiredEmptyMarkup: '<um-unit-field name="area" label="Площа" unit-name="areaUnit" unit="m2" unit-symbol="м²" locale="uk-UA" required></um-unit-field>',
    errorMarkup: '<um-unit-field name="area" label="Площа" unit-name="areaUnit" unit="m2" unit-symbol="м²" locale="uk-UA" error-message="Перевірте поле"></um-unit-field>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: '<um-unit-field name="area" label="Площа" unit-name="areaUnit" unit="m2" unit-symbol="м²" locale="uk-UA" default-value="12.5" disabled></um-unit-field>',
  },
  {
    tag: 'um-ukrainian-name-field',
    markup: `<um-ukrainian-name-field name="student" label="Студент" default-value='{"surname":"Коваль","firstName":"Олена"}'></um-ukrainian-name-field>`,
    expectedInitial: { 'student[surname]': 'Коваль', 'student[firstName]': 'Олена', 'student[patronymic]': '' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input')!, 'Бондар')
    },
    expectedAfterEdit: { 'student[surname]': 'Бондар', 'student[firstName]': 'Олена', 'student[patronymic]': '' },
    requiredEmptyMarkup: '<um-ukrainian-name-field name="student" label="Студент" required></um-ukrainian-name-field>',
    errorMarkup: '<um-ukrainian-name-field name="student" label="Студент" error-message="Перевірте поле"></um-ukrainian-name-field>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-ukrainian-name-field name="student" label="Студент" default-value='{"surname":"Коваль","firstName":"Олена"}' disabled></um-ukrainian-name-field>`,
  },
  {
    tag: 'um-address-field',
    markup: `<um-address-field name="address" label="Адреса" default-value='{"city":"Київ"}'></um-address-field>`,
    expectedInitial: { 'address[region]': '', 'address[city]': 'Київ', 'address[street]': '', 'address[building]': '', 'address[postcode]': '' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('[data-address-part="city"]')!, 'Львів')
    },
    expectedAfterEdit: { 'address[region]': '', 'address[city]': 'Львів', 'address[street]': '', 'address[building]': '', 'address[postcode]': '' },
    requiredEmptyMarkup: '<um-address-field name="address" label="Адреса" required></um-address-field>',
    errorMarkup: '<um-address-field name="address" label="Адреса" error-message="Перевірте поле"></um-address-field>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: `<um-address-field name="address" label="Адреса" default-value='{"city":"Київ"}' disabled></um-address-field>`,
  },
  {
    tag: 'um-slug-field',
    markup: '<um-slug-field name="slug" label="Адреса сторінки" default-value="algebra"></um-slug-field>',
    expectedInitial: { slug: 'algebra' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('input')!, 'geometry')
    },
    expectedAfterEdit: { slug: 'geometry' },
    requiredEmptyMarkup: '<um-slug-field name="slug" label="Адреса сторінки" required></um-slug-field>',
    errorMarkup: '<um-slug-field name="slug" label="Адреса сторінки" error-message="Перевірте поле"></um-slug-field>',
    expectedErrorText: 'Перевірте поле',
    disabledMarkup: '<um-slug-field name="slug" label="Адреса сторінки" default-value="algebra" disabled></um-slug-field>',
  },
  {
    tag: 'um-consent-field',
    markup: '<um-consent-field name="consent" version="v1" text="Я погоджуюся"></um-consent-field>',
    expectedInitial: {},
    edit(field) {
      field.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click()
    },
    expectedAfterEdit: {
      consent: 'agreed',
      consentVersion: 'v1',
      // printf 'Я погоджуюся' | shasum -a 256
      consentHash: '4b6c7fe25a2e405db15b0d4b4a7e7519888fd4bea9afb26921f0136d93bce305',
    },
    requiredEmptyMarkup: '<um-consent-field name="consent" version="v1" text="Я погоджуюся" required></um-consent-field>',
    errorMarkup: '<um-consent-field name="consent" version="v1" text="Я погоджуюся" error-message="Потрібна згода"></um-consent-field>',
    expectedErrorText: 'Потрібна згода',
    disabledMarkup: '<um-consent-field name="consent" version="v1" text="Я погоджуюся" disabled></um-consent-field>',
  },
  {
    tag: 'um-barcode-scanner',
    markup: '<um-barcode-scanner name="code" label="Інвентарний номер" default-value="UA-0042"></um-barcode-scanner>',
    expectedInitial: { code: 'UA-0042' },
    edit(field) {
      setNativeValue(field.querySelector<HTMLInputElement>('.barcode-scanner-input')!, 'UA-0043')
    },
    expectedAfterEdit: { code: 'UA-0043' },
    requiredEmptyMarkup: '<um-barcode-scanner name="code" label="Інвентарний номер" required></um-barcode-scanner>',
    errorMarkup: '<um-barcode-scanner name="code" label="Інвентарний номер" error-message="Такого номера немає"></um-barcode-scanner>',
    expectedErrorText: 'Такого номера немає',
    disabledMarkup: '<um-barcode-scanner name="code" default-value="UA-0042" disabled></um-barcode-scanner>',
  },
  // A stored file is not sent again, so these four send nothing until the person changes something.
  {
    tag: 'um-camera-capture',
    markup: '<um-camera-capture name="photo" label="Фото" src="/photo.png"></um-camera-capture>',
    expectedInitial: {},
    edit(field) {
      fakeMedia();
      (field as ValueElement).value = new File(['new'], 'new.jpg', { type: 'image/jpeg' })
    },
    expectedAfterEdit: { photo: 'new.jpg' },
    requiredEmptyMarkup: '<um-camera-capture name="photo" label="Фото" required></um-camera-capture>',
    errorMarkup: '<um-camera-capture name="photo" label="Фото" error-message="Фото нечітке"></um-camera-capture>',
    expectedErrorText: 'Фото нечітке',
    disabledMarkup: '<um-camera-capture name="photo" src="/photo.png" disabled></um-camera-capture>',
  },
  {
    tag: 'um-voice-recorder',
    markup: '<um-voice-recorder name="note" label="Голосова нотатка" src="/note.webm"></um-voice-recorder>',
    expectedInitial: {},
    edit(field) {
      fakeMedia();
      (field as ValueElement).value = new File(['new'], 'new.webm', { type: 'audio/webm' })
    },
    expectedAfterEdit: { note: 'new.webm' },
    requiredEmptyMarkup: '<um-voice-recorder name="note" label="Голосова нотатка" required></um-voice-recorder>',
    errorMarkup: '<um-voice-recorder name="note" label="Голосова нотатка" error-message="Запис порожній"></um-voice-recorder>',
    expectedErrorText: 'Запис порожній',
    disabledMarkup: '<um-voice-recorder name="note" src="/note.webm" disabled></um-voice-recorder>',
  },
  {
    tag: 'um-image-cropper',
    markup: '<um-image-cropper name="avatar" label="Аватар" src="/photo.png"></um-image-cropper>',
    expectedInitial: {},
    edit(field) {
      fakeMedia()
      field.querySelector<HTMLButtonElement>('[data-action="rotate-right"]')!.click()
    },
    expectedAfterEdit: { avatar: 'picture.png' },
    requiredEmptyMarkup: '<um-image-cropper name="avatar" label="Аватар" required></um-image-cropper>',
    errorMarkup: '<um-image-cropper name="avatar" label="Аватар" error-message="Замале зображення"></um-image-cropper>',
    expectedErrorText: 'Замале зображення',
    disabledMarkup: '<um-image-cropper name="avatar" src="/photo.png" disabled></um-image-cropper>',
  },
  {
    tag: 'um-image-annotator',
    markup: '<um-image-annotator name="defects" label="Дефекти" src="/photo.png" alt="Двері"></um-image-annotator>',
    expectedInitial: {},
    edit(field) {
      fakeMedia()
      setNativeValue(field.querySelector<HTMLInputElement>('.image-annotator-note-input')!, 'Тріщина')
      field.querySelector<HTMLButtonElement>('[data-action="add-note"]')!.click()
    },
    expectedAfterEdit: { defects: 'picture.png' },
    requiredEmptyMarkup: '<um-image-annotator name="defects" label="Дефекти" required></um-image-annotator>',
    errorMarkup: '<um-image-annotator name="defects" label="Дефекти" error-message="Позначте дефект"></um-image-annotator>',
    expectedErrorText: 'Позначте дефект',
    disabledMarkup: '<um-image-annotator name="defects" src="/photo.png" alt="Двері" disabled></um-image-annotator>',
  },
  {
    tag: 'um-text-editor',
    markup: '<um-text-editor name="about" label="Про курс" default-value="<p>Вступ</p>"></um-text-editor>',
    expectedInitial: { about: '<p>Вступ</p>' },
    edit(field) {
      const surface = field.querySelector<HTMLElement>('.text-editor-surface')!
      surface.innerHTML = '<p>Вступ до <b>права</b></p>'
      surface.dispatchEvent(new InputEvent('input', { bubbles: true }))
    },
    expectedAfterEdit: { about: '<p>Вступ до <strong>права</strong></p>' },
    requiredEmptyMarkup: '<um-text-editor name="about" label="Про курс" required></um-text-editor>',
    errorMarkup: '<um-text-editor name="about" label="Про курс" error-message="Опишіть курс"></um-text-editor>',
    expectedErrorText: 'Опишіть курс',
    disabledMarkup: '<um-text-editor name="about" default-value="<p>Вступ</p>" disabled></um-text-editor>',
  },
  {
    tag: 'um-markdown-editor',
    markup: '<um-markdown-editor name="guide" label="Інструкція" default-value="# Вступ"></um-markdown-editor>',
    expectedInitial: { guide: '# Вступ' },
    edit(field) {
      setNativeValue(field.querySelector('textarea')!, '**Нове**')
    },
    expectedAfterEdit: { guide: '**Нове**' },
    requiredEmptyMarkup: '<um-markdown-editor name="guide" label="Інструкція" required></um-markdown-editor>',
    errorMarkup: '<um-markdown-editor name="guide" label="Інструкція" error-message="Додайте інструкцію"></um-markdown-editor>',
    expectedErrorText: 'Додайте інструкцію',
    disabledMarkup: '<um-markdown-editor name="guide" default-value="# Вступ" disabled></um-markdown-editor>',
  },
  {
    tag: 'um-code-field',
    markup: '<um-code-field name="config" label="Налаштування" default-value="{}"></um-code-field>',
    expectedInitial: { config: '{}' },
    edit(field) {
      setNativeValue(field.querySelector('textarea')!, '{"seats":25}')
    },
    expectedAfterEdit: { config: '{"seats":25}' },
    requiredEmptyMarkup: '<um-code-field name="config" label="Налаштування" required></um-code-field>',
    errorMarkup: '<um-code-field name="config" label="Налаштування" error-message="Перевірте JSON"></um-code-field>',
    expectedErrorText: 'Перевірте JSON',
    disabledMarkup: '<um-code-field name="config" default-value="{}" disabled></um-code-field>',
  },
  {
    tag: 'um-upload',
    markup: '<um-upload name="attachment" label="Файл"></um-upload>',
    expectedInitial: { attachment: '' },
    requiredEmptyMarkup: '<um-upload name="attachment" label="Файл" required></um-upload>',
    errorMarkup: '<um-upload name="attachment" label="Файл" error-message="Додайте файл"></um-upload>',
    expectedErrorText: 'Додайте файл',
    disabledMarkup: '<um-upload name="attachment" disabled></um-upload>',
  },
]

function discoverRegisteredTags(): string[] {
  const matches = registerSource.matchAll(/customElements\.define\(['"]([a-z0-9-]+)['"]/g)
  return [...new Set([...matches].map(match => match[1]!))].sort()
}

const observes = (tag: string, attribute: string) =>
  (customElements.get(tag) as unknown as { observedAttributes?: readonly string[] }).observedAttributes?.includes(attribute) ?? false

/**
 * `form.reset()` plus the work that elements postpone until the browser has restored its own controls. A clock that
 * waits for the next minute is not part of it.
 */
function resetForm(form: HTMLFormElement) {
  form.reset()
  vi.advanceTimersByTime(0)
}

describe('plain HTML <form> participation for um-* fields', () => {
  // A range sends two values, so it has two names.
  const namedTags = discoverRegisteredTags().filter(tag => observes(tag, 'name') || observes(tag, 'start-name'))

  it('covers every registered um-* element that has a `name` or `start-name` attribute', () => {
    const covered = [...fieldScenarios.map(item => item.tag), ...Object.keys(NOT_FORM_FIELDS)]
    expect(covered.sort()).toEqual(namedTags)
  })

  it('leaves out an error or required check only where the element has no such attribute', () => {
    const withoutError = fieldScenarios.filter(item => !item.errorMarkup).map(item => item.tag)
    const withoutRequired = fieldScenarios.filter(item => !item.requiredEmptyMarkup).map(item => item.tag)
    expect(withoutError.sort()).toEqual(Object.keys(FIELDS_WITHOUT_ERROR_TEXT).sort())
    expect(withoutRequired.sort()).toEqual(Object.keys(FIELDS_WITHOUT_REQUIRED).sort())
    expect(withoutError.filter(tag => observes(tag, 'error-message'))).toEqual([])
    expect(withoutRequired.filter(tag => observes(tag, 'required'))).toEqual([])
  })

  it('edits every field except a file input, which jsdom cannot fill', () => {
    expect(fieldScenarios.filter(item => !item.edit).map(item => item.tag)).toEqual(['um-upload'])
  })

  describe.each(fieldScenarios)('$tag', (scenario) => {
    it('submits its value, submits an edit, and returns to the start value on reset', async () => {
      const form = mountForm(scenario.markup)
      expect(readFormData(form)).toEqual(scenario.expectedInitial)

      if (!scenario.edit) return
      scenario.edit(form.firstElementChild as HTMLElement)
      await Promise.resolve()
      expect(readFormData(form)).toEqual(scenario.expectedAfterEdit)

      resetForm(form)
      await Promise.resolve()
      expect(readFormData(form)).toEqual(scenario.expectedInitial)
    })

    it.runIf(scenario.requiredEmptyMarkup)('blocks the form while it is required and empty', () => {
      const form = mountForm(scenario.requiredEmptyMarkup!)
      const submitted = vi.fn((event: Event) => event.preventDefault())
      form.addEventListener('submit', submitted)

      expect(form.checkValidity()).toBe(false)
      form.requestSubmit()
      expect(submitted).not.toHaveBeenCalled()
    })

    it.runIf(scenario.errorMarkup)('shows an error text and connects it to the invalid control', () => {
      const form = mountForm(scenario.errorMarkup!)
      // ARIA does not allow `aria-invalid` on a group, so a field of several controls has only the description.
      // A `<fieldset>` is a group without the attribute. A plain button, which shows the text of an editable text, has none either.
      const invalid = [...form.querySelectorAll('[aria-invalid="true"], fieldset[data-invalid="true"], [role="group"][data-invalid="true"], [data-invalid="true"] [role="group"], [data-invalid="true"] > .editable-text-display')]
      expect(invalid.length).toBeGreaterThan(0)
      const descriptions = invalid.flatMap(control => (control.getAttribute('aria-describedby') ?? '').split(' '))
      const described = descriptions.map(id => document.getElementById(id)?.textContent ?? '').join(' ')
      expect(described).toContain(scenario.expectedErrorText)
    })

    it('sends nothing while it is disabled', () => {
      expect([...browserFormData(mountForm(scenario.disabledMarkup))]).toEqual([])
    })
  })

  it('submits readonly fields while omitting disabled fields in a plain HTML form', () => {
    const form = mountForm(`
      <um-input name="readonlyField" label="Readonly" value="locked-value" readonly></um-input>
      <um-textarea name="readonlyNotes" label="Notes" value="audit-log" readonly></um-textarea>
      <um-input name="disabledField" label="Disabled" value="ignored" disabled></um-input>
    `)
    expect(readFormData(form)).toEqual({
      readonlyField: 'locked-value',
      readonlyNotes: 'audit-log',
    })
  })

  it('submits a multi-field plain HTML form with um-button submitter, validation, and reset', async () => {
    const form = mountForm(`
      <um-input name="student" label="Студент" required></um-input>
      <um-select name="faculty" label="Факультет" value="cs" options='[{"value":"cs","label":"Інформатика"},{"value":"law","label":"Право"}]'></um-select>
      <um-checkbox name="agree" value="yes" required>Підтверджую дані</um-checkbox>
      <um-textarea name="comment" label="Коментар" value="Денна форма"></um-textarea>
      <um-button type="submit" name="intent" value="enroll">Записатися</um-button>
      <um-button type="reset">Скинути</um-button>
    `)

    const submittedPayloads: Record<string, string | string[]>[] = []
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      submittedPayloads.push(readFormData(form, (event as SubmitEvent).submitter))
    })

    const submitButton = form.querySelector<HTMLButtonElement>('um-button[type="submit"] button')!
    const resetButton = form.querySelector<HTMLButtonElement>('um-button[type="reset"] button')!

    // Invalid form blocks submit
    form.requestSubmit(submitButton)
    expect(submittedPayloads).toHaveLength(0)
    expect(form.checkValidity()).toBe(false)

    // Fill required fields and submit
    setNativeValue(form.querySelector<HTMLInputElement>('um-input input')!, 'Марія Коваленко')
    form.querySelector<HTMLInputElement>('um-checkbox input[type="checkbox"]')!.click()
    expect(form.checkValidity()).toBe(true)

    form.requestSubmit(submitButton)
    expect(submittedPayloads).toEqual([{
      student: 'Марія Коваленко',
      faculty: 'cs',
      agree: 'yes',
      comment: 'Денна форма',
      intent: 'enroll',
    }])

    // Reset restores initial values
    resetButton.click()
    vi.runAllTimers()
    await Promise.resolve()
    expect(readFormData(form)).toEqual({
      student: '',
      faculty: 'cs',
      comment: 'Денна форма',
    })
  })
})
