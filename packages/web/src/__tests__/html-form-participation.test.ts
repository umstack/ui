import { afterEach, describe, expect, it, vi } from 'vitest'
import registerSource from '../register.ts?raw'
import '../register.js'
import { FORM_PARTICIPATION_EXCEPTIONS, NON_FORM_FIELD_NAMED_TAGS } from './html-form-exceptions.js'

afterEach(() => {
  document.body.replaceChildren()
})

interface FieldScenario {
  tag: string
  /** Build the markup inside a plain `<form>` with an initial value. */
  markup: string
  /** Expected FormData entries for the initial value. */
  expectedInitial: Record<string, string | string[]>
  /** Optional mutation to simulate user input/change, and expected updated FormData. */
  mutate?: (form: HTMLFormElement) => void
  expectedAfterMutate?: Record<string, string | string[]>
  /** Markup for required empty validation check (`form.checkValidity() === false`). */
  requiredEmptyMarkup?: string
  /** Markup with server/client `error-message` attribute (and optional `validation-state="invalid"`). */
  errorMarkup?: string
  expectedErrorText?: string
  /** Markup with `disabled` attribute verifying omission from `FormData`. */
  disabledMarkup?: string
  disabledFieldName?: string
  /** Whether `form.reset()` restores initial value in jsdom. */
  skipResetCheck?: boolean
}

function readFormData(form: HTMLFormElement, submitter?: HTMLElement | null): Record<string, string | string[]> {
  const data = submitter ? new FormData(form, submitter) : new FormData(form)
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

const fieldScenarios: FieldScenario[] = [
  {
    tag: 'um-input',
    markup: '<um-input name="fullName" label="ПІБ" value="Олена Коваль"></um-input>',
    expectedInitial: { fullName: 'Олена Коваль' },
    mutate(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input')!, 'Тарас Шевченко')
    },
    expectedAfterMutate: { fullName: 'Тарас Шевченко' },
    requiredEmptyMarkup: '<um-input name="fullName" label="ПІБ" required></um-input>',
    errorMarkup: '<um-input name="fullName" label="ПІБ" validation-state="invalid" error-message="Вкажіть імʼя"></um-input>',
    expectedErrorText: 'Вкажіть імʼя',
    disabledMarkup: '<um-input name="fullName" value="Олена" disabled></um-input>',
    disabledFieldName: 'fullName',
  },
  {
    tag: 'um-textarea',
    markup: '<um-textarea name="notes" label="Примітка" value="Початковий текст"></um-textarea>',
    expectedInitial: { notes: 'Початковий текст' },
    mutate(form) {
      setNativeValue(form.querySelector<HTMLTextAreaElement>('textarea')!, 'Оновлена примітка')
    },
    expectedAfterMutate: { notes: 'Оновлена примітка' },
    requiredEmptyMarkup: '<um-textarea name="notes" label="Примітка" required></um-textarea>',
    errorMarkup: '<um-textarea name="notes" label="Примітка" error-message="Заповніть примітку"></um-textarea>',
    expectedErrorText: 'Заповніть примітку',
    disabledMarkup: '<um-textarea name="notes" value="Приховано" disabled></um-textarea>',
    disabledFieldName: 'notes',
  },
  {
    tag: 'um-select',
    markup: `<um-select name="faculty" label="Факультет" value="cs" options='[{"value":"cs","label":"Інформатика"},{"value":"math","label":"Математика"}]'></um-select>`,
    expectedInitial: { faculty: 'cs' },
    mutate(form) {
      const select = form.querySelector<HTMLSelectElement>('select')!
      select.value = 'math'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    },
    expectedAfterMutate: { faculty: 'math' },
    requiredEmptyMarkup: `<um-select name="faculty" label="Факультет" placeholder="Оберіть" required options='[{"value":"cs","label":"Інформатика"}]'></um-select>`,
    errorMarkup: `<um-select name="faculty" label="Факультет" error-message="Оберіть факультет" options='[{"value":"cs","label":"Інформатика"}]'></um-select>`,
    expectedErrorText: 'Оберіть факультет',
    disabledMarkup: `<um-select name="faculty" value="cs" disabled options='[{"value":"cs","label":"Інформатика"}]'></um-select>`,
    disabledFieldName: 'faculty',
  },
  {
    tag: 'um-checkbox',
    markup: '<um-checkbox name="consent" value="accepted" checked>Погоджуюсь</um-checkbox>',
    expectedInitial: { consent: 'accepted' },
    mutate(form) {
      const input = form.querySelector<HTMLInputElement>('input[type="checkbox"]')!
      input.click()
    },
    expectedAfterMutate: {},
    requiredEmptyMarkup: '<um-checkbox name="consent" value="accepted" required>Погоджуюсь</um-checkbox>',
    disabledMarkup: '<um-checkbox name="consent" value="accepted" checked disabled>Погоджуюсь</um-checkbox>',
    disabledFieldName: 'consent',
  },
  {
    tag: 'um-checkbox-group',
    markup: `<um-checkbox-group name="channels" label="Канали" default-value='["email"]'><um-checkbox value="email">Email</um-checkbox><um-checkbox value="sms">SMS</um-checkbox></um-checkbox-group>`,
    expectedInitial: { channels: 'email' },
    mutate(form) {
      const boxes = form.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      boxes[1]!.click()
    },
    expectedAfterMutate: { channels: ['email', 'sms'] },
    requiredEmptyMarkup: `<um-checkbox-group name="channels" label="Канали" required><um-checkbox value="email">Email</um-checkbox></um-checkbox-group>`,
    errorMarkup: `<um-checkbox-group name="channels" label="Канали" validation-state="invalid" error-message="Оберіть хоча б один канал"><um-checkbox value="email">Email</um-checkbox></um-checkbox-group>`,
    expectedErrorText: 'Оберіть хоча б один канал',
    disabledMarkup: `<um-checkbox-group name="channels" default-value='["email"]' disabled><um-checkbox value="email">Email</um-checkbox></um-checkbox-group>`,
    disabledFieldName: 'channels',
  },
  {
    tag: 'um-radio-group',
    markup: `<um-radio-group name="plan" label="Тариф" value="pro"><um-radio value="basic">Базовий</um-radio><um-radio value="pro">Про</um-radio></um-radio-group>`,
    expectedInitial: { plan: 'pro' },
    mutate(form) {
      const radios = form.querySelectorAll<HTMLInputElement>('input[type="radio"]')
      radios[0]!.click()
    },
    expectedAfterMutate: { plan: 'basic' },
    requiredEmptyMarkup: `<um-radio-group name="plan" label="Тариф" required><um-radio value="basic">Базовий</um-radio><um-radio value="pro">Про</um-radio></um-radio-group>`,
    disabledMarkup: `<um-radio-group name="plan" value="pro" disabled><um-radio value="pro">Про</um-radio></um-radio-group>`,
    disabledFieldName: 'plan',
  },
  {
    tag: 'um-radio',
    markup: '<um-radio name="delivery" value="courier" checked>Курʼєр</um-radio>',
    expectedInitial: { delivery: 'courier' },
    disabledMarkup: '<um-radio name="delivery" value="courier" checked disabled>Курʼєр</um-radio>',
    disabledFieldName: 'delivery',
  },
  {
    tag: 'um-switch',
    markup: '<um-switch name="notifications" value="yes" checked>Сповіщення</um-switch>',
    expectedInitial: { notifications: 'yes' },
    mutate(form) {
      form.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click()
    },
    expectedAfterMutate: {},
    requiredEmptyMarkup: '<um-switch name="notifications" required>Сповіщення</um-switch>',
    disabledMarkup: '<um-switch name="notifications" value="yes" checked disabled>Сповіщення</um-switch>',
    disabledFieldName: 'notifications',
  },
  {
    tag: 'um-slider',
    markup: '<um-slider name="volume" label="Гучність" min="0" max="100" value="40"></um-slider>',
    expectedInitial: { volume: '40' },
    mutate(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input[type="range"]')!, '75')
    },
    expectedAfterMutate: { volume: '75' },
    disabledMarkup: '<um-slider name="volume" value="40" disabled></um-slider>',
    disabledFieldName: 'volume',
  },
  {
    tag: 'um-number-input',
    markup: '<um-number-input name="credits" label="Кредити" min="1" max="30" value="6"></um-number-input>',
    expectedInitial: { credits: '6' },
    mutate(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input')!, '12')
    },
    expectedAfterMutate: { credits: '12' },
    requiredEmptyMarkup: '<um-number-input name="credits" label="Кредити" required></um-number-input>',
    errorMarkup: '<um-number-input name="credits" label="Кредити" error-message="Невірна кількість кредитів"></um-number-input>',
    expectedErrorText: 'Невірна кількість кредитів',
    disabledMarkup: '<um-number-input name="credits" value="6" disabled></um-number-input>',
    disabledFieldName: 'credits',
  },
  {
    tag: 'um-search-input',
    markup: '<um-search-input name="query" label="Пошук" value="Київ"></um-search-input>',
    expectedInitial: { query: 'Київ' },
    mutate(form) {
      setNativeValue(form.querySelector<HTMLInputElement>('input')!, 'Львів')
    },
    expectedAfterMutate: { query: 'Львів' },
    requiredEmptyMarkup: '<um-search-input name="query" label="Пошук" required></um-search-input>',
    errorMarkup: '<um-search-input name="query" label="Пошук" error-message="Введіть пошуковий запит"></um-search-input>',
    expectedErrorText: 'Введіть пошуковий запит',
    disabledMarkup: '<um-search-input name="query" value="Київ" disabled></um-search-input>',
    disabledFieldName: 'query',
  },
  {
    tag: 'um-date-input',
    markup: '<um-date-input name="startDate" label="Дата початку" default-value="2026-09-01"></um-date-input>',
    expectedInitial: { startDate: '2026-09-01' },
    requiredEmptyMarkup: '<um-date-input name="startDate" label="Дата початку" required></um-date-input>',
    errorMarkup: '<um-date-input name="startDate" label="Дата початку" validation-state="invalid" error-message="Некоректна дата"></um-date-input>',
    expectedErrorText: 'Некоректна дата',
    disabledMarkup: '<um-date-input name="startDate" default-value="2026-09-01" disabled></um-date-input>',
    disabledFieldName: 'startDate',
  },
  {
    tag: 'um-date-picker',
    markup: '<um-date-picker name="examDate" label="Дата іспиту" default-value="2026-12-25"></um-date-picker>',
    expectedInitial: { examDate: '2026-12-25' },
    requiredEmptyMarkup: '<um-date-picker name="examDate" label="Дата іспиту" required></um-date-picker>',
    errorMarkup: '<um-date-picker name="examDate" label="Дата іспиту" validation-state="invalid" error-message="Оберіть дату іспиту"></um-date-picker>',
    expectedErrorText: 'Оберіть дату іспиту',
    disabledMarkup: '<um-date-picker name="examDate" default-value="2026-12-25" disabled></um-date-picker>',
    disabledFieldName: 'examDate',
  },
  {
    tag: 'um-autocomplete',
    markup: `<um-autocomplete name="city" label="Місто" default-value="kyiv" items='[{"value":"kyiv","label":"Київ"},{"value":"lviv","label":"Львів"}]'></um-autocomplete>`,
    expectedInitial: { city: 'kyiv' },
    requiredEmptyMarkup: `<um-autocomplete name="city" label="Місто" required items='[{"value":"kyiv","label":"Київ"}]'></um-autocomplete>`,
    errorMarkup: `<um-autocomplete name="city" label="Місто" validation-state="invalid" error-message="Оберіть місто" items='[{"value":"kyiv","label":"Київ"}]'></um-autocomplete>`,
    expectedErrorText: 'Оберіть місто',
    disabledMarkup: `<um-autocomplete name="city" default-value="kyiv" disabled items='[{"value":"kyiv","label":"Київ"}]'></um-autocomplete>`,
    disabledFieldName: 'city',
  },
  {
    tag: 'um-multi-autocomplete',
    markup: `<um-multi-autocomplete name="tags" label="Теги" default-selected-keys='["ts","web"]' items='[{"value":"ts","label":"TypeScript"},{"value":"web","label":"Web"}]'></um-multi-autocomplete>`,
    expectedInitial: { tags: ['ts', 'web'] },
    requiredEmptyMarkup: `<um-multi-autocomplete name="tags" label="Теги" required items='[{"value":"ts","label":"TypeScript"}]'></um-multi-autocomplete>`,
    errorMarkup: `<um-multi-autocomplete name="tags" label="Теги" validation-state="invalid" error-message="Оберіть тег" items='[{"value":"ts","label":"TypeScript"}]'></um-multi-autocomplete>`,
    expectedErrorText: 'Оберіть тег',
    disabledMarkup: `<um-multi-autocomplete name="tags" default-selected-keys='["ts"]' disabled items='[{"value":"ts","label":"TypeScript"}]'></um-multi-autocomplete>`,
    disabledFieldName: 'tags',
  },
  {
    tag: 'um-color-picker',
    markup: '<um-color-picker name="brandColor" label="Колір" default-value="#2563eb"></um-color-picker>',
    expectedInitial: { brandColor: '#2563eb' },
    requiredEmptyMarkup: '<um-color-picker name="brandColor" label="Колір" required></um-color-picker>',
    errorMarkup: '<um-color-picker name="brandColor" label="Колір" error-message="Невірний HEX-колір"></um-color-picker>',
    expectedErrorText: 'Невірний HEX-колір',
    disabledMarkup: '<um-color-picker name="brandColor" default-value="#2563eb" disabled></um-color-picker>',
    disabledFieldName: 'brandColor',
  },
  {
    tag: 'um-masked-input',
    markup: '<um-masked-input name="card" label="Код" mask="##-##" default-value="1234"></um-masked-input>',
    expectedInitial: { card: '1234' },
    requiredEmptyMarkup: '<um-masked-input name="card" label="Код" mask="##-##" required></um-masked-input>',
    errorMarkup: '<um-masked-input name="card" label="Код" mask="##-##" error-message="Введіть повний код"></um-masked-input>',
    expectedErrorText: 'Введіть повний код',
    disabledMarkup: '<um-masked-input name="card" mask="##-##" default-value="1234" disabled></um-masked-input>',
    disabledFieldName: 'card',
  },
  {
    tag: 'um-phone-field',
    markup: '<um-phone-field name="phone" label="Телефон" default-country="UA" default-value="+380671234567"></um-phone-field>',
    expectedInitial: { phone: '+380671234567' },
    requiredEmptyMarkup: '<um-phone-field name="phone" label="Телефон" default-country="UA" required></um-phone-field>',
    errorMarkup: '<um-phone-field name="phone" label="Телефон" default-country="UA" error-message="Невірний номер телефону"></um-phone-field>',
    expectedErrorText: 'Невірний номер телефону',
    disabledMarkup: '<um-phone-field name="phone" default-country="UA" default-value="+380671234567" disabled></um-phone-field>',
    disabledFieldName: 'phone',
  },
  {
    tag: 'um-money-field',
    markup: '<um-money-field name="amount" currency-name="currency" label="Сума" currency="UAH" default-value="1250.50"></um-money-field>',
    expectedInitial: { amount: '1250.50', currency: 'UAH' },
    requiredEmptyMarkup: '<um-money-field name="amount" label="Сума" currency="UAH" required></um-money-field>',
    errorMarkup: '<um-money-field name="amount" label="Сума" currency="UAH" error-message="Вкажіть коректну суму"></um-money-field>',
    expectedErrorText: 'Вкажіть коректну суму',
    disabledMarkup: '<um-money-field name="amount" currency-name="currency" currency="UAH" default-value="1250.50" disabled></um-money-field>',
    disabledFieldName: 'amount',
  },
  {
    tag: 'um-signature-pad',
    markup: '<um-signature-pad name="signature" label="Підпис"></um-signature-pad>',
    expectedInitial: { signature: '' },
    requiredEmptyMarkup: '<um-signature-pad name="signature" label="Підпис" required></um-signature-pad>',
    errorMarkup: '<um-signature-pad name="signature" label="Підпис" error-message="Потрібен підпис"></um-signature-pad>',
    expectedErrorText: 'Потрібен підпис',
    disabledMarkup: '<um-signature-pad name="signature" disabled></um-signature-pad>',
    disabledFieldName: 'signature',
  },
  {
    tag: 'um-tree-select',
    markup: `<um-tree-select name="dept" label="Підрозділ" default-selected-keys='["fe"]' items='[{"value":"eng","label":"Інженерія","children":[{"value":"fe","label":"Фронтенд"}]}]'></um-tree-select>`,
    expectedInitial: { dept: 'fe' },
    requiredEmptyMarkup: `<um-tree-select name="dept" label="Підрозділ" required items='[{"value":"eng","label":"Інженерія"}]'></um-tree-select>`,
    errorMarkup: `<um-tree-select name="dept" label="Підрозділ" error-message="Оберіть підрозділ" items='[{"value":"eng","label":"Інженерія"}]'></um-tree-select>`,
    expectedErrorText: 'Оберіть підрозділ',
    disabledMarkup: `<um-tree-select name="dept" default-selected-keys='["fe"]' disabled items='[{"value":"fe","label":"Фронтенд"}]'></um-tree-select>`,
    disabledFieldName: 'dept',
  },
  {
    tag: 'um-transfer-list',
    markup: `<um-transfer-list name="roles" label="Ролі" default-value='["editor"]' items='[{"value":"viewer","label":"Читач"},{"value":"editor","label":"Редактор"}]'></um-transfer-list>`,
    expectedInitial: { roles: 'editor' },
    requiredEmptyMarkup: `<um-transfer-list name="roles" label="Ролі" required items='[{"value":"viewer","label":"Читач"}]'></um-transfer-list>`,
    errorMarkup: `<um-transfer-list name="roles" label="Ролі" error-message="Оберіть принаймні одну роль" items='[{"value":"viewer","label":"Читач"}]'></um-transfer-list>`,
    expectedErrorText: 'Оберіть принаймні одну роль',
    disabledMarkup: `<um-transfer-list name="roles" default-value='["editor"]' disabled items='[{"value":"editor","label":"Редактор"}]'></um-transfer-list>`,
    disabledFieldName: 'roles',
  },
  {
    tag: 'um-upload',
    markup: '<um-upload name="attachment" label="Файл"></um-upload>',
    expectedInitial: { attachment: '' },
    requiredEmptyMarkup: '<um-upload name="attachment" label="Файл" required></um-upload>',
    errorMarkup: '<um-upload name="attachment" label="Файл" error-message="Додайте файл"></um-upload>',
    expectedErrorText: 'Додайте файл',
    disabledMarkup: '<um-upload name="attachment" disabled></um-upload>',
    disabledFieldName: 'attachment',
    skipResetCheck: true,
  },
]

function discoverRegisteredTags(): string[] {
  const matches = registerSource.matchAll(/customElements\.define\(['"]([a-z0-9-]+)['"]/g)
  return [...new Set([...matches].map(match => match[1]!))].sort()
}

describe('plain HTML <form> participation for um-* fields', () => {
  it('discovers every registered um-* element with a `name` attribute and ensures coverage or an explicit exception', () => {
    const scenarioTags = new Set(fieldScenarios.map(item => item.tag))
    const uncovered: string[] = []

    for (const tag of discoverRegisteredTags()) {
      const ctor = customElements.get(tag) as (CustomElementConstructor & { observedAttributes?: string[] }) | undefined
      expect(ctor, `${tag} should be registered`).toBeDefined()
      const observed = ctor?.observedAttributes ?? []
      if (!observed.includes('name')) continue
      if (tag in NON_FORM_FIELD_NAMED_TAGS || tag in FORM_PARTICIPATION_EXCEPTIONS) continue
      if (!scenarioTags.has(tag)) uncovered.push(tag)
    }

    expect(uncovered).toEqual([])
  })

  for (const scenario of fieldScenarios) {
    // oxlint-disable-next-line vitest/valid-title -- parameterized suite names each custom element tag dynamically
    describe(scenario.tag, () => {
      it('submits initial value and updated values in a plain HTML <form>', async () => {
        const form = mountForm(scenario.markup)
        expect(readFormData(form)).toEqual(scenario.expectedInitial)

        if (scenario.mutate && scenario.expectedAfterMutate) {
          scenario.mutate(form)
          expect(readFormData(form)).toEqual(scenario.expectedAfterMutate)

          if (!scenario.skipResetCheck) {
            form.reset()
            await Promise.resolve()
            expect(readFormData(form)).toEqual(scenario.expectedInitial)
          }
        }
      })

      if (scenario.requiredEmptyMarkup) {
        it('blocks plain HTML form submission when required and empty', () => {
          const form = mountForm(scenario.requiredEmptyMarkup!)
          const submitted = vi.fn((event: Event) => event.preventDefault())
          form.addEventListener('submit', submitted)

          expect(form.checkValidity()).toBe(false)
          form.requestSubmit()
          expect(submitted).not.toHaveBeenCalled()
        })
      }

      if (scenario.errorMarkup && scenario.expectedErrorText) {
        it('displays error messages and marks the control invalid', () => {
          const form = mountForm(scenario.errorMarkup!)
          expect(form.textContent).toContain(scenario.expectedErrorText)
          const hasInvalidMarker =
            form.querySelector('[aria-invalid="true"]') !== null ||
            form.querySelector('[data-invalid="true"]') !== null
          expect(hasInvalidMarker).toBe(true)
        })
      }

      if (scenario.disabledMarkup && scenario.disabledFieldName) {
        it('omits disabled fields from FormData', () => {
          const form = mountForm(scenario.disabledMarkup!)
          const data = new FormData(form)
          expect(data.has(scenario.disabledFieldName!)).toBe(false)
        })
      }
    })
  }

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
    await Promise.resolve()
    expect(readFormData(form)).toEqual({
      student: '',
      faculty: 'cs',
      comment: 'Денна форма',
    })
  })
})
