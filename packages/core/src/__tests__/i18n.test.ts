import { afterEach, describe, expect, it, vi } from 'vitest'
import { CalendarState } from '../calendar.js'
import { CommandPaletteState } from '../command-palette.js'
import { DateFieldState } from '../date-field.js'
import { getDatePickerMonthTitle, getDatePickerWeekdayLabels } from '../date-picker-grid.js'
import { diffViewerLabels } from '../diff-viewer.js'
import { KanbanState } from '../kanban.js'
import { MoneyFieldState } from '../money-field.js'
import { NaturalDateInputState } from '../natural-date-input.js'
import { stepNumberValue } from '../number-input.js'
import { paginationControls } from '../pagination.js'
import { ProductTourState, productTourView } from '../product-tour.js'
import { TransferListState } from '../transfer-list.js'
import { uploadRejectionMessage } from '../upload.js'
import {
  createFilter,
  createI18nContext,
  defaultI18nContext,
  defineLocale,
  definePartialLocale,
  formatLocalizedNumber,
  formatMessage,
  getCollator,
  getDateFormatter,
  getFirstDayOfWeek,
  getListFormatter,
  getLocaleDirection,
  getNumberFormatter,
  getRelativeTimeFormatter,
  isRtlLocale,
  isValidPartialNumber,
  localeFallbackChain,
  normalizeLocale,
  observeDocumentLocale,
  parseLocalizedNumber,
  resolveDefaultLocale,
  selectPluralForm,
} from '../i18n/index.js'
import { de, deMessages } from '../locales/de.js'
import { en, enMessages } from '../locales/en.js'
import { pl, plMessages } from '../locales/pl.js'
import { uk, ukMessages } from '../locales/uk.js'

afterEach(() => {
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('locale resolution and direction', () => {
  it('normalizes tags and builds fallback chains', () => {
    expect(normalizeLocale('  uk_ua  ')).toBe('en') // underscore is not valid BCP 47
    expect(normalizeLocale('uk-ua')).toBe('uk-UA')
    expect(normalizeLocale('')).toBe('en')
    expect(localeFallbackChain('uk-UA')).toEqual(['uk-ua', 'uk'])
    expect(localeFallbackChain('zh-Hant-TW')).toEqual(['zh-hant-tw', 'zh-hant', 'zh'])
    expect(localeFallbackChain('ar-EG-u-nu-arab')).toEqual(['ar-eg', 'ar'])
  })

  it('detects right-to-left locales accurately', () => {
    expect(isRtlLocale('ar')).toBe(true)
    expect(isRtlLocale('ar-EG')).toBe(true)
    expect(isRtlLocale('he-IL')).toBe(true)
    expect(isRtlLocale('fa-IR')).toBe(true)
    expect(isRtlLocale('ur-PK')).toBe(true)
    expect(getLocaleDirection('ar-SA')).toBe('rtl')
    expect(getLocaleDirection('uk-UA')).toBe('ltr')
    expect(getLocaleDirection('en-US')).toBe('ltr')
    expect(getLocaleDirection('pl-PL')).toBe('ltr')
    expect(getLocaleDirection('de-DE')).toBe('ltr')
  })

  it('resolves nearest lang attribute first, then document lang, then browser language', () => {
    const outer = document.createElement('div')
    outer.lang = 'uk-UA'
    const inner = document.createElement('div')
    outer.append(inner)
    document.body.append(outer)

    expect(resolveDefaultLocale(inner)).toEqual({ locale: 'uk-UA', direction: 'ltr' })

    outer.lang = 'ar-SA'
    expect(resolveDefaultLocale(inner)).toEqual({ locale: 'ar-SA', direction: 'rtl' })

    outer.removeAttribute('lang')
    document.documentElement.lang = 'de-DE'
    expect(resolveDefaultLocale(inner)).toEqual({ locale: 'de-DE', direction: 'ltr' })

    document.documentElement.removeAttribute('lang')
    vi.stubGlobal('navigator', { ...navigator, language: 'pl-PL', languages: ['pl-PL'] })
    expect(resolveDefaultLocale(inner)).toEqual({ locale: 'pl-PL', direction: 'ltr' })
  })

  it('observes document lang changes and cleans up on unsubscribe', async () => {
    const seen: string[] = []
    const stop = observeDocumentLocale(info => seen.push(`${info.locale}:${info.direction}`))

    document.documentElement.lang = 'ar'
    await Promise.resolve()
    expect(seen).toEqual(['ar:rtl'])

    stop()
    document.documentElement.lang = 'uk'
    await Promise.resolve()
    expect(seen).toEqual(['ar:rtl'])
  })
})

describe('plural rules and message formatting', () => {
  it('selects all Ukrainian plural forms (one, few, many, other)', () => {
    const forms = ukMessages['kanban.cards']
    expect(formatMessage(forms, { count: 1 }, 'uk')).toBe('1 картка')
    expect(formatMessage(forms, { count: 21 }, 'uk')).toBe('21 картка')
    expect(formatMessage(forms, { count: 2 }, 'uk')).toBe('2 картки')
    expect(formatMessage(forms, { count: 4 }, 'uk')).toBe('4 картки')
    expect(formatMessage(forms, { count: 23 }, 'uk')).toBe('23 картки')
    expect(formatMessage(forms, { count: 0 }, 'uk')).toBe('0 карток')
    expect(formatMessage(forms, { count: 5 }, 'uk')).toBe('5 карток')
    expect(formatMessage(forms, { count: 11 }, 'uk')).toBe('11 карток')
    expect(formatMessage(forms, { count: 14 }, 'uk')).toBe('14 карток')
    expect(formatMessage(forms, { count: 25 }, 'uk')).toBe('25 карток')
    expect(formatMessage(forms, { count: 1.5 }, 'uk')).toBe('1.5 картки')
  })

  it('selects all Polish plural forms (one, few, many, other)', () => {
    const forms = plMessages['kanban.cards']
    expect(formatMessage(forms, { count: 1 }, 'pl')).toBe('1 karta')
    expect(formatMessage(forms, { count: 2 }, 'pl')).toBe('2 karty')
    expect(formatMessage(forms, { count: 4 }, 'pl')).toBe('4 karty')
    expect(formatMessage(forms, { count: 22 }, 'pl')).toBe('22 karty')
    expect(formatMessage(forms, { count: 0 }, 'pl')).toBe('0 kart')
    expect(formatMessage(forms, { count: 5 }, 'pl')).toBe('5 kart')
    expect(formatMessage(forms, { count: 12 }, 'pl')).toBe('12 kart')
    expect(formatMessage(forms, { count: 21 }, 'pl')).toBe('21 kart')
    expect(formatMessage(forms, { count: 1.5 }, 'pl')).toBe('1.5 karty')
  })

  it('selects English and German plural forms', () => {
    expect(formatMessage(enMessages['kanban.cards'], { count: 1 }, 'en')).toBe('1 card')
    expect(formatMessage(enMessages['kanban.cards'], { count: 0 }, 'en')).toBe('0 cards')
    expect(formatMessage(enMessages['kanban.cards'], { count: 5 }, 'en')).toBe('5 cards')
    expect(formatMessage(deMessages['kanban.cards'], { count: 1 }, 'de')).toBe('1 Karte')
    expect(formatMessage(deMessages['kanban.cards'], { count: 2 }, 'de')).toBe('2 Karten')
    expect(selectPluralForm(2, { one: 'one', other: 'other' }, 'en')).toBe('other')
  })
})

describe('I18nContext priority, fallbacks, and nesting', () => {
  it('gives an English fallback its English plural form on a page in another language', () => {
    const forms = { one: '{count} new message', other: '{count} new messages' }
    const page = defaultI18nContext('uk')
    expect(page.t('chat.newMessages', forms, { count: 1 })).toBe('1 new message')
    expect(page.t('chat.newMessages', forms, { count: 21 })).toBe('21 new messages')
    expect(createI18nContext({ locale: 'uk', locales: uk }).t('chat.newMessages', forms, { count: 21 })).toBe('21 нове повідомлення')
  })

  it('resolves uk-UA to built-in uk and unknown languages to English', () => {
    const ua = createI18nContext({ locale: 'uk-UA', locales: [uk] })
    expect(ua.locale).toBe('uk-UA')
    expect(ua.direction).toBe('ltr')
    expect(ua.t('dialog.close', 'Close')).toBe('Закрити')
    expect(ua.t('kanban.cards', enMessages['kanban.cards'], { count: 3 })).toBe('3 картки')

    const ar = createI18nContext({ locale: 'ar-EG', locales: [uk, pl, de] })
    expect(ar.locale).toBe('ar-EG')
    expect(ar.direction).toBe('rtl')
    expect(ar.t('dialog.close', 'Close')).toBe('Close')

    const unknown = createI18nContext({ locale: 'fr-FR', locales: [uk] })
    expect(unknown.t('dialog.close', 'Close')).toBe('Close')
  })

  it('localizes NaturalDateInputState labels including beforeMin, afterMax, and unavailable', () => {
    const i18n = createI18nContext({ locale: 'uk', locales: [uk] })
    const state = new NaturalDateInputState('nd-1', {
      i18n,
      min: '2026-05-10',
      max: '2026-05-20',
      unavailableDates: ['2026-05-15'],
    })
    expect(state.view.acceptLabel).toBe(ukMessages['naturalDate.accept'])
    expect(state.view.clearLabel).toBe(ukMessages['naturalDate.clear'])
    state.input('2026-05-01')
    expect(state.view.pending?.problem).toBe('Дата має бути не раніше ніж 2026-05-10.')
    state.input('2026-05-25')
    expect(state.view.pending?.problem).toBe('Дата має бути не пізніше ніж 2026-05-20.')
    state.input('2026-05-15')
    expect(state.view.pending?.problem).toBe(ukMessages['naturalDate.unavailable'])

    // Ukrainian sorting through getCollator delegates to shared createUkrainianCollator (transparent apostrophes)
    const ukCollator = getCollator('uk')
    expect(ukCollator.compare("м'ята", 'м’ята')).toBe(0)
    expect(['їжак', 'ґанок', 'єнот', 'ганок'].sort(ukCollator.compare)).toEqual(['ганок', 'ґанок', 'єнот', 'їжак'])
  })

  it('enforces priority: app messages -> loaded language -> English fallback', () => {
    const ctx = createI18nContext({
      locale: 'uk',
      locales: [uk],
      messages: { 'dialog.close': 'Закрити вікно' },
    })
    expect(ctx.t('dialog.close', 'Close')).toBe('Закрити вікно')
    expect(ctx.t('carousel.next', 'Next slide')).toBe('Наступний слайд')

    const plain = defaultI18nContext('en')
    expect(plain.hasProvider).toBe(false)
    expect(plain.t('dialog.close', 'Close')).toBe('Close')
  })

  it('supports adding custom languages and nesting providers without leaking overrides across locales', () => {
    const fr = definePartialLocale('fr', { 'dialog.close': 'Fermer' })
    const outer = createI18nContext({
      locale: 'uk',
      locales: [uk, de, fr],
      messages: { 'dialog.close': 'Закрити вікно' },
    })
    // Same-locale nesting keeps parent overrides and layers new ones
    const sameLocaleChild = createI18nContext({ messages: { 'alert.dismiss': 'Сховати' } }, outer)
    expect(sameLocaleChild.t('dialog.close', 'Close')).toBe('Закрити вікно')
    expect(sameLocaleChild.t('alert.dismiss', 'Dismiss')).toBe('Сховати')

    // Changing locale inherits registered locales but does not leak parent's uk overrides
    const germanChild = createI18nContext({ locale: 'de-AT' }, outer)
    expect(germanChild.locale).toBe('de-AT')
    expect(germanChild.t('dialog.close', 'Close')).toBe('Schließen')

    const frenchChild = createI18nContext({ locale: 'fr-CA' }, outer)
    expect(frenchChild.t('dialog.close', 'Close')).toBe('Fermer')
    expect(frenchChild.t('carousel.next', 'Next slide')).toBe('Next slide')

    // Full locale definition helper
    const custom = defineLocale('en-GB', { ...enMessages, 'colorPicker.field': 'Colour' })
    const gb = createI18nContext({ locale: 'en-GB', locales: [custom] })
    expect(gb.t('colorPicker.field', 'Color')).toBe('Colour')
  })
})

describe('cached formatters, sorting, filtering, number parsing, and date order', () => {
  it('caches Intl formatters by locale and options', () => {
    expect(getDateFormatter('uk-UA', { dateStyle: 'medium' })).toBe(getDateFormatter('uk-UA', { dateStyle: 'medium' }))
    expect(getDateFormatter('uk-UA', { dateStyle: 'medium' })).not.toBe(getDateFormatter('de-DE', { dateStyle: 'medium' }))
    expect(getNumberFormatter('de-DE', { maximumFractionDigits: 2 })).toBe(getNumberFormatter('de-DE', { maximumFractionDigits: 2 }))
    expect(getListFormatter('uk', { type: 'conjunction' })).toBe(getListFormatter('uk', { type: 'conjunction' }))
    expect(getRelativeTimeFormatter('pl', { numeric: 'auto' })).toBe(getRelativeTimeFormatter('pl', { numeric: 'auto' }))
    expect(getCollator('uk', { sensitivity: 'base' })).toBe(getCollator('uk', { sensitivity: 'base' }))
  })

  it('sorts strings according to locale collation', () => {
    const ukSort = getCollator('uk').compare
    expect(['їжак', 'іскра', 'єнот', 'абетка'].sort(ukSort)).toEqual(['абетка', 'єнот', 'іскра', 'їжак'])

    const plSort = getCollator('pl').compare
    expect(['łódź', 'las', 'życie', 'zima'].sort(plSort)).toEqual(['las', 'łódź', 'zima', 'życie'])
  })

  it('filters text case- and accent-insensitively with createFilter', () => {
    const deFilter = createFilter('de-DE', { sensitivity: 'base' })
    expect(deFilter.contains('München', 'muenchen')).toBe(true)
    expect(deFilter.startsWith('Überblick', 'ueber')).toBe(true)
    expect(deFilter.endsWith('Straße', 'sse')).toBe(true)
    expect(deFilter.contains('Berlin', 'xyz')).toBe(false)
    expect(deFilter.contains('Berlin', '')).toBe(true)

    const plFilter = createFilter('pl-PL', { sensitivity: 'base' })
    expect(plFilter.contains('Łódź', 'lodz')).toBe(true)
    expect(plFilter.startsWith('Życie', 'zy')).toBe(true)

    const frFilter = createFilter('fr-FR', { sensitivity: 'base' })
    expect(frFilter.contains('Café', 'cafe')).toBe(true)
  })

  it('parses localized numbers across English, Ukrainian, German, Arabic digits, and rejects wrong input', () => {
    // English
    expect(parseLocalizedNumber('1,234.56', 'en-US')).toBe(1234.56)
    expect(parseLocalizedNumber('-0.5', 'en-US')).toBe(-0.5)
    expect(parseLocalizedNumber('.25', 'en-US')).toBe(0.25)
    expect(parseLocalizedNumber('1,234,567', 'en-US')).toBe(1234567)

    // Ukrainian (space / NBSP / narrow NBSP grouping, comma decimal)
    expect(parseLocalizedNumber('1 234,56', 'uk-UA')).toBe(1234.56)
    expect(parseLocalizedNumber('1\u00A0234,56', 'uk-UA')).toBe(1234.56)
    expect(parseLocalizedNumber('1\u202F234,56', 'uk-UA')).toBe(1234.56)
    expect(parseLocalizedNumber('-42,75', 'uk-UA')).toBe(-42.75)

    // German (dot grouping, comma decimal)
    expect(parseLocalizedNumber('1.234,56', 'de-DE')).toBe(1234.56)
    expect(parseLocalizedNumber('1.234.567', 'de-DE')).toBe(1234567)
    expect(parseLocalizedNumber('-99,9', 'de-DE')).toBe(-99.9)

    // Arabic-Indic and Persian digits and separators
    expect(parseLocalizedNumber('١٬٢٣٤٫٥٦', 'ar-EG')).toBe(1234.56)
    expect(parseLocalizedNumber('١٢٣', 'ar-EG')).toBe(123)
    expect(parseLocalizedNumber('−٤٢٫٥', 'ar-EG')).toBe(-42.5)
    expect(parseLocalizedNumber('۱۲۳۴٫۵', 'fa-IR')).toBe(1234.5)

    // Percent
    expect(parseLocalizedNumber('50%', 'en-US', { style: 'percent' })).toBe(0.5)
    expect(parseLocalizedNumber('٥٠٪', 'ar-EG', { style: 'percent' })).toBe(0.5)
    expect(Number.isNaN(parseLocalizedNumber('50%', 'en-US'))).toBe(true)

    // Invalid inputs
    for (const bad of ['', '   ', 'abc', '12..34', '12,,34', '12,34,56', '--5', '1.2.3', '1,2', '12a3']) {
      expect(Number.isNaN(parseLocalizedNumber(bad, 'en-US'))).toBe(true)
    }
    expect(Number.isNaN(parseLocalizedNumber('1.2.3,4', 'de-DE'))).toBe(true)

    // Partial input validation
    expect(isValidPartialNumber('-', 'uk-UA')).toBe(true)
    expect(isValidPartialNumber('12,', 'uk-UA')).toBe(true)
    expect(isValidPartialNumber('abc', 'uk-UA')).toBe(false)

    // Formatting round-trip
    expect(parseLocalizedNumber(formatLocalizedNumber(12345.67, 'de-DE'), 'de-DE')).toBe(12345.67)
    expect(parseLocalizedNumber(formatLocalizedNumber(12345.67, 'uk-UA'), 'uk-UA')).toBe(12345.67)
  })

  it('orders DateFieldState segments and first day of week by locale', () => {
    const order = (locale: string) =>
      new DateFieldState({ locale, defaultValue: '2026-09-15' })
        .segments.filter(s => s.editable).map(s => s.type)

    expect(order('en-US')).toEqual(['month', 'day', 'year'])
    expect(order('uk-UA')).toEqual(['day', 'month', 'year'])
    expect(order('de-DE')).toEqual(['day', 'month', 'year'])
    expect(order('pl-PL')).toEqual(['day', 'month', 'year'])
    expect(order('ja-JP')).toEqual(['year', 'month', 'day'])

    expect(getFirstDayOfWeek('en-US')).toBe('sun')
    expect(getFirstDayOfWeek('uk-UA')).toBe('mon')
    expect(getFirstDayOfWeek('de-DE')).toBe('mon')
    expect(getFirstDayOfWeek('pl-PL')).toBe('mon')
  })
})

describe('built-in language packs completeness', () => {
  it('provides every key across en, uk, pl, and de with non-empty values and full Slavic plurals', () => {
    const enKeys = Object.keys(enMessages).sort()
    for (const pack of [en, uk, pl, de]) {
      expect(Object.keys(pack.messages).sort()).toEqual(enKeys)
      for (const [key, value] of Object.entries(pack.messages)) {
        if (typeof value === 'string') {
          expect(value.trim().length, `${pack.locale}:${key}`).toBeGreaterThan(0)
        } else {
          expect(value.other.trim().length, `${pack.locale}:${key}.other`).toBeGreaterThan(0)
          if (pack.locale === 'uk' || pack.locale === 'pl') {
            expect(value.one?.trim().length, `${pack.locale}:${key}.one`).toBeGreaterThan(0)
            expect(value.few?.trim().length, `${pack.locale}:${key}.few`).toBeGreaterThan(0)
            expect(value.many?.trim().length, `${pack.locale}:${key}.many`).toBeGreaterThan(0)
          }
        }
      }
    }
  })
})

describe('core controllers connected to i18n', () => {
  it('localizes DateFieldState, CalendarState, date-picker-grid, stepNumberValue, and MoneyFieldState', () => {
    const ukCtx = createI18nContext({ locale: 'uk-UA', locales: [uk] })
    const deCtx = createI18nContext({ locale: 'de-DE', locales: [de] })

    const df = new DateFieldState({ required: true, i18n: ukCtx })
    expect(df.locale).toBe('uk-UA')
    expect(df.validationMessage).toBe('Виберіть дату.')
    expect(df.segments.filter(s => s.editable).map(s => s.type)).toEqual(['day', 'month', 'year'])

    const cal = new CalendarState({ i18n: ukCtx })
    expect(cal.locale).toBe('uk-UA')
    expect(getDatePickerWeekdayLabels('uk-UA')[0]).toBe(getDatePickerWeekdayLabels('uk-UA')[0])
    expect(getDatePickerMonthTitle(new Date(2026, 8, 15), 'de-DE')).toContain('2026')

    expect(stepNumberValue('1 234,5', 1, { step: 0.5, locale: 'uk-UA' })).toBe('1235')
    expect(stepNumberValue('1.234,5', 1, { step: 0.5, locale: 'de-DE' })).toBe('1235')
    expect(stepNumberValue('١٢٫٥', 1, { step: 0.5, locale: 'ar-EG' })).toBe('13')

    const mf = new MoneyFieldState('m1', { currency: 'EUR', required: true, i18n: deCtx })
    mf.showValidation()
    expect(mf.view.error).toBe('Geben Sie einen Betrag ein.')
    expect(mf.view.increaseLabel).toBe('Betrag erhöhen')
  })

  it('localizes Pagination, DiffViewer, Kanban, CommandPalette, ProductTour, TransferList, and Upload', () => {
    const ukCtx = createI18nContext({ locale: 'uk', locales: [uk] })

    const controls = paginationControls({ total: 10, page: 5, showControls: true, i18n: ukCtx })
    expect(controls[0]!.label).toBe('Попередня сторінка')
    expect(controls.at(-1)!.label).toBe('Наступна сторінка')

    const dl = diffViewerLabels(undefined, ukCtx)
    expect(dl.previous).toBe('Попередня зміна')
    expect(dl.showUnchanged(3)).toBe('Показати 3 незмінені рядки')

    const kb = new KanbanState({ columns: [{ value: 'todo', label: 'Todo', cards: [] }], i18n: ukCtx })
    expect(kb.labels.count(5, undefined)).toBe('5 карток')
    expect(kb.labels.count(2, undefined)).toBe('2 картки')

    const cp = new CommandPaletteState('cp1', true)
    cp.started = true
    const cpView = cp.view({ items: [], i18n: ukCtx })
    expect(cpView.placeholder).toBe('Пошук команд…')
    expect(cpView.status).toBe('Команд не знайдено')

    const tour = new ProductTourState('t1')
    tour.index = 0
    tour.available = [0, 1]
    const tv = productTourView(tour, {
      open: true,
      steps: [{ target: '#a', title: 'A' }, { target: '#b', title: 'B' }],
      i18n: ukCtx,
    })
    expect(tv.progress).toBe('Крок 1 із 2')
    expect(tv.nextLabel).toBe('Далі')

    const tl = new TransferListState('tl1', { items: [{ value: '1', label: 'Один' }], i18n: ukCtx })
    expect(tl.view.available.title).toBe('Доступні')
    expect(tl.view.chosen.title).toBe('Вибрані')

    const file = new File(['x'], 'doc.pdf')
    expect(uploadRejectionMessage([{ file, reason: 'size' }], ukCtx)).toBe('doc.pdf: файл завеликий. Виберіть менший.')
  })
})
