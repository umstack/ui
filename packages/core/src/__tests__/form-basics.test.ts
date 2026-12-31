import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { AddressFieldState } from '../address-field.js'
import { ChoiceCardsState } from '../choice-cards.js'
import { ConsentFieldState, hashConsentText } from '../consent-field.js'
import { RatingState } from '../rating.js'
import { SlugFieldState, slugifyTitle } from '../slug-field.js'
import { SurveyGridState } from '../survey-grid.js'
import { splitUkrainianFullName, UkrainianNameFieldState } from '../ukrainian-name-field.js'
import { parseUnitNumber, UnitFieldState } from '../unit-field.js'

describe('ChoiceCards core logic', () => {
  const options = [
    { value: 'online', title: 'Online', imageSrc: '/img/online.svg' },
    { value: 'campus', title: 'Campus', imageSrc: '/img/campus.svg' },
    { value: 'hybrid', title: 'Hybrid', disabled: true },
  ]

  it('enforces single vs multiple selection and ignores disabled cards', () => {
    const single = new ChoiceCardsState('c1', { options, selectionMode: 'single', required: true })
    expect(single.view.customValidity).not.toBe('')
    expect(single.toggle('hybrid', true).changed).toBe(false)
    expect(single.toggle('online', true).value).toEqual(['online'])
    expect(single.toggle('campus', true).value).toEqual(['campus'])
    expect(single.view.customValidity).toBe('')

    const multi = new ChoiceCardsState('c2', { options, selectionMode: 'multiple' })
    expect(multi.toggle('online', true).value).toEqual(['online'])
    expect(multi.toggle('campus', true).value).toEqual(['online', 'campus'])
    expect(multi.toggle('online', false).value).toEqual(['campus'])
  })
})

describe('SurveyGrid core logic', () => {
  const scale = [{ value: '1', label: 'No' }, { value: '2', label: 'Yes' }]
  const questions = [{ id: 'q1', label: 'Clear goals' }, { id: 'q2', label: 'Useful tasks' }]

  it('tracks answers per question, validates required rows, and resets', () => {
    const state = new SurveyGridState('sg1', { questions, scale, required: true })
    state.showValidation()
    expect(state.view.error).toContain('Answer')
    state.answer('q1', '2')
    expect(state.view.status).toBe('Clear goals: Yes.')
    state.answer('q2', '1')
    expect(state.view.error).toBe('')
    state.reset()
    expect(state.values).toEqual({})
  })
})

describe('Rating core logic', () => {
  it('clamps bounds, supports star and number variants, and clears when allowed', () => {
    const state = new RatingState('rt1', { max: 5, variant: 'star', allowClear: true, defaultValue: 3 })
    expect(state.value).toBe(3)
    expect(state.view.items.map(i => i.filled)).toEqual([true, true, true, false, false])
    expect(state.select(5).value).toBe(5)
    expect(state.select(99).changed).toBe(false)
    expect(state.clear().value).toBeNull()
    expect(state.view.status).toBe('Rating cleared.')
    state.reset()
    expect(state.value).toBe(3)
  })
})

describe('UnitField core logic', () => {
  it('parses decimal text with comma or dot, rejects invalid input, and switches units', () => {
    expect(parseUnitNumber('12,5')).toEqual({ kind: 'number', value: '12.5', numeric: 12.5 })
    expect(parseUnitNumber('1 250.25')).toEqual({ kind: 'number', value: '1250.25', numeric: 1250.25 })
    expect(parseUnitNumber('abc')).toEqual({ kind: 'invalid' })

    const state = new UnitFieldState('u1', {
      locale: 'en',
      units: [
        { value: 'kg', symbol: 'kg', label: 'kilograms' },
        { value: 'm2', symbol: 'm²', label: 'square metres' },
      ],
      min: 0,
      max: 100,
    })
    state.input('42,5')
    expect(state.value).toBe('42.5')
    expect(state.selectUnit('m2').unit).toBe('m2')
    expect(state.view.status).toBe('42.5 square metres')

    state.input('150')
    state.showValidation()
    expect(state.view.error).toContain('100 m²')

    const fixed = new UnitFieldState('u2', { unit: 'kg', unitSymbol: 'kg', unitLabel: 'kilograms' })
    expect(fixed.view.describedBy).toContain('u2-unit')
  })
})

describe('UkrainianNameField core logic', () => {
  it('splits pasted Ukrainian full names with apostrophes and hyphens, keeping patronymic optional', () => {
    expect(splitUkrainianFullName('Шевченко Тарас Григорович')).toEqual({
      surname: 'Шевченко', firstName: 'Тарас', patronymic: 'Григорович',
    })
    expect(splitUkrainianFullName('Квітка-Основ’яненко, Григорій Федорович')).toEqual({
      surname: 'Квітка-Основ’яненко', firstName: 'Григорій', patronymic: 'Федорович',
    })
    expect(splitUkrainianFullName('Лук’яненко Мар’яна')).toEqual({
      surname: 'Лук’яненко', firstName: 'Мар’яна', patronymic: '',
    })
    expect(splitUkrainianFullName('Тарас')).toBeNull()

    const state = new UkrainianNameFieldState('un1', { required: true })
    state.pasteFullName('Коваль Олена')
    state.showValidation()
    expect(state.value).toEqual({ surname: 'Коваль', firstName: 'Олена', patronymic: '' })
    expect(state.view.error).toBe('')
    expect(state.view.parts[2]!.required).toBe(false)
  })
})

describe('AddressField core logic', () => {
  it('provides standard autocomplete tokens and validates Ukrainian 5-digit postcodes', () => {
    const state = new AddressFieldState('ad1', { autocompleteSection: 'shipping', required: true })
    expect(state.view.parts.map(p => p.autocomplete)).toEqual([
      'shipping address-level1',
      'shipping address-level2',
      'shipping address-line1',
      'shipping address-line2',
      'shipping postal-code',
    ])

    state.updatePart('postcode', '123')
    state.showValidation()
    expect(state.view.error).toContain('5-digit')
    expect(state.view.parts[4]!.customValidity).not.toBe('')

    state.updatePart('postcode', '01001')
    expect(state.view.parts[4]!.customValidity).toBe('')
  })
})

describe('ConsentField core logic', () => {
  it('matches standard SHA-256 over UTF-8 Ukrainian text, is never pre-ticked, and unticks on text change', () => {
    const text = 'Я погоджуюся на обробку персональних даних для вступу.'
    const expectedHash = createHash('sha256').update(text, 'utf8').digest('hex')
    expect(hashConsentText(text)).toBe(expectedHash)

    const state = new ConsentFieldState('cf1', { text, version: '2026-09-v1' })
    expect(state.record.agreed).toBe(false)

    state.toggle(true)
    expect(state.record).toEqual({ agreed: true, version: '2026-09-v1', hash: expectedHash })

    // Changing text or version automatically unticks consent
    state.sync({ text: `${text} Оновлено.`, version: '2026-09-v2' })
    expect(state.record.agreed).toBe(false)
    expect(state.view.status).toContain('changed')
  })
})

describe('SlugField core logic', () => {
  it('transliterates Ukrainian titles cleanly and stops following after manual edit until re-synced', () => {
    expect(slugifyTitle('Європа і Київ — Зголошення 2026!')).toBe('yevropa-i-kyiv-zgholoshennia-2026')
    expect(slugifyTitle('Їжак та Юрій: Щастя і Ґанок')).toBe('yizhak-ta-yurii-shchastia-i-ganok')
    expect(slugifyTitle('Café résumé — 101')).toBe('cafe-resume-101')

    const state = new SlugFieldState('sl1', { source: 'Вступ до алгебри' })
    expect(state.value).toBe('vstup-do-alhebry')
    expect(state.isFollowing).toBe(true)

    state.sync({ source: 'Лінійна алгебра' })
    expect(state.value).toBe('liniina-alhebra')

    // Manual edit detaches from source
    state.input('my-custom-course')
    expect(state.isFollowing).toBe(false)
    state.sync({ source: 'Зовсім інша назва' })
    expect(state.value).toBe('my-custom-course')

    // Re-sync follows title again
    state.followSource()
    expect(state.isFollowing).toBe(true)
    expect(state.value).toBe('zovsim-insha-nazva')

    // Non-empty defaultValue starts in manual mode and does not overwrite on source change
    const existing = new SlugFieldState('sl2', { defaultValue: 'existing-slug', source: 'Початкова назва' })
    expect(existing.isFollowing).toBe(false)
    existing.sync({ defaultValue: 'existing-slug', source: 'Оновлена назва' })
    expect(existing.value).toBe('existing-slug')
  })
})

describe('ConsentField hash', () => {
  it('equals SHA-256 around every padding boundary, for Ukrainian text, and for a long document', () => {
    const texts = [0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 128].map(length => 'a'.repeat(length))
    texts.push('ї'.repeat(28), 'Згода 📚 №1\r\n\tІм’я', 'Їжак '.repeat(20_000))
    for (const text of texts) {
      expect(hashConsentText(text), `${text.length} characters`)
        .toBe(createHash('sha256').update(text, 'utf8').digest('hex'))
    }
    // The published FIPS 180-4 example.
    expect(hashConsentText('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('hashes a text once, not on every render', () => {
    const encode = vi.spyOn(TextEncoder.prototype, 'encode')
    try {
      const state = new ConsentFieldState('cf2', { text: 'Згода', version: '1' })
      for (let render = 0; render < 5; render++) {
        state.sync({ text: 'Згода', version: '1' })
        void state.view
      }
      expect(encode).toHaveBeenCalledTimes(1)
      state.sync({ text: 'Нова згода', version: '1' })
      expect(encode).toHaveBeenCalledTimes(2)
    } finally {
      encode.mockRestore()
    }
  })
})

describe('Ukrainian full names', () => {
  it.each([
    // Order "surname, first name, patronymic" and "first name, patronymic, surname".
    ['Коваленко Олена Петрівна', ['Коваленко', 'Олена', 'Петрівна']],
    ['Олена Петрівна Коваленко', ['Коваленко', 'Олена', 'Петрівна']],
    ['Тарас Шевченко', ['Шевченко', 'Тарас', '']],
    ['Шевченко Тарас', ['Шевченко', 'Тарас', '']],
    // An uppercase surname, as documents write it, and other spaces and dashes.
    ['КОВАЛЬ\u00a0Ілля\tКузьмич', ['КОВАЛЬ', 'Ілля', 'Кузьмич']],
    ['Нечуй – Левицький Іван Семенович', ['Нечуй-Левицький', 'Іван', 'Семенович']],
    // A comma follows a surname of two words.
    ['Гулак Артемовський, Петро Петрович', ['Гулак Артемовський', 'Петро', 'Петрович']],
    ['Абрамович Роман Аркадійович', ['Абрамович', 'Роман', 'Аркадійович']],
    ['Олена Петрівна', ['', 'Олена', 'Петрівна']],
  ])('splits "%s"', (text, [surname, firstName, patronymic]) => {
    expect(splitUkrainianFullName(text)).toEqual({ surname, firstName, patronymic })
  })

  it.each([
    'Тарас Григорович', // a patronymic or a surname
    'Данило Роман', // two first names
    'Гулак Артемовський Петро Петрович', // four words without a comma
    'Коваль, Олена, Петрівна',
    'Коваленко',
    '',
  ])('leaves "%s" in one field instead of guessing', text => {
    expect(splitUkrainianFullName(text)).toBeNull()
  })
})

describe('Unit numbers', () => {
  it.each([
    ['1,234', 'en', '1234'],
    ['1,234', 'uk', '1.234'],
    ['1.234', 'en', '1.234'],
    ['1.234', 'uk', '1.234'],
    ['1.234', 'de', '1234'],
    ['1.234,5', 'uk', '1234.5'],
    ['1,234,567', 'uk', '1234567'],
    ['0,250', 'en', '0.25'],
    ['12345678901234567890.123', 'en', '12345678901234567890.123'],
    ['0,1000', 'uk', '0.1'],
  ])('reads "%s" in %s as %s', (text, locale, value) => {
    expect(parseUnitNumber(text, locale)).toMatchObject({ kind: 'number', value })
  })

  it.each(['1,23,4', '1.2.3', '12 kg', '(5)', '--5', '1e5'])('refuses "%s"', text => {
    expect(parseUnitNumber(text, 'en')).toEqual({ kind: 'invalid' })
  })

  it('checks limits and steps exactly', () => {
    const state = new UnitFieldState('u3', { locale: 'en', unit: 'kg', min: 0, max: '9007199254740993', step: 0.1 })
    state.showValidation()
    const errorFor = (text: string) => {
      state.input(text)
      return state.view.error
    }
    expect(errorFor('0.3')).toBe('')
    expect(errorFor('0.35')).toContain('0.1 kg')
    expect(errorFor('9007199254740993')).toBe('')
    expect(errorFor('9007199254740994')).toContain('9007199254740993 kg')
  })
})

describe('Slug letters and length', () => {
  it.each([
    ['Łódź Straße Ærø', 'lodz-strasse-aero'],
    ['O’Brien’s guide', 'obriens-guide'],
    ['Сім’я', 'simia'],
    ['Объявление об экзамене', 'obyavlenye-ob-ekzamene'],
    ['数学', ''],
  ])('turns "%s" into "%s"', (title, slug) => {
    expect(slugifyTitle(title)).toBe(slug)
  })

  it('cuts a long title between words', () => {
    expect(slugifyTitle('algebra and geometry', 15)).toBe('algebra-and')
    expect(slugifyTitle('algebra and geometry', 11)).toBe('algebra-and')
    expect(slugifyTitle('electroencephalography', 7)).toBe('electro')
  })
})

describe('Address postcode patterns', () => {
  const customValidity = (postcodePattern: RegExp | string, postcode: string) =>
    new AddressFieldState('ad2', { postcodePattern, defaultValue: { postcode } }).view.parts[4]!.customValidity

  it('gives the same answer each time for a pattern with the `g` flag', () => {
    const state = new AddressFieldState('ad3', { postcodePattern: /\d{2}-\d{3}/g, defaultValue: { postcode: '00-950' } })
    expect([1, 2, 3].map(() => state.view.parts[4]!.customValidity)).toEqual(['', '', ''])
  })

  it('refuses a very long postcode without running a slow pattern', () => {
    const pattern = /(a+)+/
    const run = vi.spyOn(RegExp.prototype, 'exec')
    expect(customValidity(pattern, `${'a'.repeat(40)}!`)).not.toBe('')
    expect(run.mock.calls.some(([text]) => text.length > 12)).toBe(false)
    run.mockRestore()
  })

  it('accepts any postcode with an empty or unreadable pattern', () => {
    expect(customValidity('', 'SW1A 1AA')).toBe('')
    expect(customValidity('(', 'SW1A 1AA')).toBe('')
  })
})
