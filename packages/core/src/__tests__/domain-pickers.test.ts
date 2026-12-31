import { describe, expect, it, vi } from 'vitest'
import {
  countryCodes,
  countryFlag,
  createCountryPickerState,
  listCountries,
} from '../country-picker.js'
import {
  createCurrencyPickerState,
  currencyCodes,
  currencySymbol,
  listCurrencies,
} from '../currency-picker.js'
import {
  createLanguagePickerState,
  languageCodes,
  listLanguages,
  normalizeLanguageTag,
} from '../language-picker.js'
import {
  createTimeZonePickerState,
  describeTimeZone,
  formatUtcOffset,
  listTimeZones,
  normalizeTimeZone,
  supportedTimeZones,
} from '../time-zone-picker.js'
import { cachedFormat } from '../catalog-picker.js'
import { ukrainianTimeZoneCities } from '../time-zone-cities-uk.js'

describe('country-picker core', () => {
  it('builds regional-indicator flags and rejects malformed codes', () => {
    expect(countryFlag('ua')).toBe('🇺🇦')
    expect(countryFlag('PL')).toBe('🇵🇱')
    expect(countryFlag('123')).toBe('')
    expect(countryFlag('')).toBe('')
    expect(countryCodes().length).toBeGreaterThan(200)
  })

  it('pins preferred countries, localizes into Ukrainian, and matches aliases and Ukrainian queries', () => {
    const list = listCountries({ locale: 'uk', preferred: ['UA', 'PL'] })
    expect(list[0]!.value).toBe('UA')
    expect(list[1]!.value).toBe('PL')
    expect(list[0]!.label).toBe('Україна')

    const state = createCountryPickerState('cp', { locale: 'uk', preferred: ['UA'] })
    expect(state.show()).toBe(true)
    state.search('україна')
    expect(state.view.entries.some(entry => entry.value === 'UA')).toBe(true)

    state.search('uk')
    expect(state.view.entries[0]!.value).toBe('GB')
    expect(state.select('UA')).toEqual({ changed: true, nextValue: 'UA' })
    expect(state.value).toBe('UA')
  })

  it('enforces controlled value ownership and form validation', () => {
    const state = createCountryPickerState('cp-ctrl', { value: 'UA', required: true })
    state.show()
    const res = state.select('PL')
    expect(res).toEqual({ changed: true, nextValue: 'PL' })
    // Controlled owner did not update prop, so value stays UA.
    expect(state.value).toBe('UA')

    const emptyReq = createCountryPickerState('cp-req', { required: true })
    emptyReq.showValidation()
    expect(emptyReq.view.error).toBe('Choose a country.')
  })
})

describe('language-picker core', () => {
  it('normalizes BCP-47 tags, includes native autonyms, and searches across scripts', () => {
    expect(normalizeLanguageTag('en_gb')).toBe('en-GB')
    expect(normalizeLanguageTag(' UK ')).toBe('uk')
    expect(languageCodes().length).toBeGreaterThan(50)

    const items = listLanguages({ locale: 'en', preferred: ['uk', 'en'] })
    expect(items[0]!.value).toBe('uk')
    expect(items[0]!.secondary?.toLowerCase()).toContain('україн')
    expect(items[0]!.secondaryLang).toBe('uk')

    const state = createLanguagePickerState('lp', { locale: 'en' })
    state.show()
    state.search('українська')
    expect(state.view.entries[0]!.value).toBe('uk')
    state.search('العربية')
    expect(state.view.entries.some(entry => entry.value === 'ar')).toBe(true)
  })
})

describe('time-zone-picker core', () => {
  it('normalizes legacy IANA aliases and formats UTC offsets accurately across DST dates', () => {
    expect(normalizeTimeZone('Europe/Kiev')).toBe('Europe/Kyiv')
    expect(formatUtcOffset(120)).toBe('UTC+02:00')
    expect(formatUtcOffset(-330)).toBe('UTC-05:30')
    expect(formatUtcOffset(0)).toBe('UTC+00:00')
    expect(supportedTimeZones().length).toBeGreaterThan(30)

    // Winter (standard time): Kyiv is UTC+02:00; Summer (DST): Kyiv is UTC+03:00.
    const winter = describeTimeZone('Europe/Kyiv', { now: Date.UTC(2026, 0, 15, 12, 0), locale: 'en-GB', hour12: false })
    const summer = describeTimeZone('Europe/Kyiv', { now: Date.UTC(2026, 6, 15, 12, 0), locale: 'en-GB', hour12: false })
    expect(winter?.offset).toBe('UTC+02:00')
    expect(winter?.currentTime).toBe('14:00')
    expect(summer?.offset).toBe('UTC+03:00')
    expect(summer?.currentTime).toBe('15:00')
    expect(describeTimeZone('Mars/Olympus')).toBeUndefined()
  })

  it('sorts zones by UTC offset, pins preferred zones, and searches by city, offset, or Ukrainian name', () => {
    const fixed = Date.UTC(2026, 0, 15, 12, 0)
    const items = listTimeZones({
      timeZones: ['Asia/Tokyo', 'America/New_York', 'UTC', 'Europe/Kyiv'],
      now: fixed,
      hour12: false,
      locale: 'en-GB',
    })
    expect(items.map(i => i.value)).toEqual(['America/New_York', 'UTC', 'Europe/Kyiv', 'Asia/Tokyo'])
    expect(items[2]!.trailing).toBe('14:00')

    const state = createTimeZonePickerState('tz', {
      timeZones: ['America/New_York', 'UTC', 'Europe/Kyiv', 'Asia/Tokyo'],
      preferred: ['Europe/Kyiv'],
      now: fixed,
    })
    state.show()
    expect(state.view.entries[0]!.value).toBe('Europe/Kyiv')
    state.search('Київ')
    expect(state.view.entries[0]!.value).toBe('Europe/Kyiv')
    state.search('+09:00')
    expect(state.view.entries[0]!.value).toBe('Asia/Tokyo')
  })
})

describe('currency-picker core', () => {
  it('extracts narrow symbols, localizes into Ukrainian, and searches by aliases and symbols', () => {
    expect(currencyCodes().length).toBeGreaterThan(40)
    expect(currencySymbol('UAH', 'uk')).toBe('₴')
    expect(currencySymbol('USD', 'en')).toBe('$')
    expect(currencySymbol('EUR', 'en')).toBe('€')

    const list = listCurrencies({ currencies: ['USD', 'EUR', 'UAH', 'JPY'], preferred: ['UAH'], locale: 'uk' })
    expect(list[0]!.value).toBe('UAH')
    expect(list[0]!.badge).toBe('₴')

    const state = createCurrencyPickerState('curr', { currencies: ['USD', 'EUR', 'UAH', 'PLN'], locale: 'uk' })
    state.show()
    state.search('грн')
    expect(state.view.entries[0]!.value).toBe('UAH')
    state.search('€')
    expect(state.view.entries[0]!.value).toBe('EUR')
  })
})

describe('time zone rules', () => {
  const at = (zone: string, now: number) => describeTimeZone(zone, { now, locale: 'en-GB', hour12: false })
  const winter = Date.UTC(2026, 0, 15, 12, 0)

  it('knows half-hour and 45-minute offsets, and half an hour of summer time', () => {
    const offsets = Object.fromEntries(['Asia/Kolkata', 'Asia/Kathmandu', 'America/St_Johns', 'Australia/Lord_Howe', 'Pacific/Chatham'].map(zone => {
      const info = at(zone, winter)!
      return [zone, [info.offset, info.currentTime]]
    }))
    expect(offsets).toEqual({
      'Asia/Kolkata': ['UTC+05:30', '17:30'],
      'Asia/Kathmandu': ['UTC+05:45', '17:45'],
      'America/St_Johns': ['UTC-03:30', '08:30'],
      'Australia/Lord_Howe': ['UTC+11:00', '23:00'],
      'Pacific/Chatham': ['UTC+13:45', '01:45'],
    })
    expect(at('Australia/Lord_Howe', Date.UTC(2026, 6, 15, 12, 0))!.offset).toBe('UTC+10:30')
  })

  it('changes the offset in the minute when summer time starts and ends in Kyiv', () => {
    const start = Date.UTC(2026, 2, 29, 1, 0)
    expect([at('Europe/Kyiv', start - 60_000)!, at('Europe/Kyiv', start)!].map(info => [info.offset, info.currentTime]))
      .toEqual([['UTC+02:00', '02:59'], ['UTC+03:00', '04:00']])
    const end = Date.UTC(2026, 9, 25, 1, 0)
    expect([at('Europe/Kyiv', end - 60_000)!, at('Europe/Kyiv', end)!].map(info => [info.offset, info.currentTime]))
      .toEqual([['UTC+03:00', '03:59'], ['UTC+02:00', '03:00']])
  })

  it('offers each place once under its current name, and shows a stored old name', () => {
    const zones = supportedTimeZones()
    expect(new Set(zones).size).toBe(zones.length)
    expect(zones).toEqual(expect.arrayContaining(['UTC', 'Europe/Kyiv', 'Asia/Kolkata']))
    for (const old of ['Europe/Kiev', 'Asia/Calcutta', 'Etc/UTC', 'GMT']) expect(zones).not.toContain(old)
    const state = createTimeZonePickerState('tz', { defaultValue: 'Europe/Kiev', now: winter, timeZones: ['Europe/Kiev', 'Europe/Kyiv'] })
    expect(state.view.value).toBe('Europe/Kyiv')
    expect(state.view.displayText).toContain('Kyiv')
    state.show()
    expect(state.view.entries.map(entry => [entry.value, entry.selected])).toEqual([['Europe/Kyiv', true]])
  })

  it.each([
    ['+2', 'Europe/Kyiv'],
    ['UTC+02:00', 'Europe/Kyiv'],
    ['gmt+2', 'Europe/Kyiv'],
    ['\u22125', 'America/New_York'],
    ['+5:30', 'Asia/Kolkata'],
    ['kyiv', 'Europe/Kyiv'],
    ['Kiev', 'Europe/Kyiv'],
    ['Київ', 'Europe/Kyiv'],
    ['new york', 'America/New_York'],
    ['calcutta', 'Asia/Kolkata'],
  ])('finds %s', (query, expected) => {
    const state = createTimeZonePickerState('tz', { now: winter, timeZones: ['Asia/Tokyo', 'America/New_York', 'Pacific/Honolulu', 'Asia/Kolkata', 'Europe/Kyiv'] })
    state.show()
    state.search(query)
    expect(state.view.entries.map(entry => entry.value)).toEqual([expected])
  })

  it('names cities and regions in Ukrainian, sorts them by the Ukrainian alphabet, and finds them', () => {
    const options = { locale: 'uk', cityNames: ukrainianTimeZoneCities, now: winter, timeZones: ['Europe/Helsinki', 'Europe/Kyiv', 'Europe/Athens', 'Asia/Tokyo', 'Europe/Chisinau'] }
    expect(listTimeZones(options).map(item => item.label)).toEqual(['Афіни (Європа)', 'Гельсінкі (Європа)', 'Київ (Європа)', 'Кишинів (Європа)', 'Токіо (Азія)'])
    const state = createTimeZonePickerState('tz', options)
    state.show()
    for (const [query, zone] of [['токіо', 'Asia/Tokyo'], ['tokyo', 'Asia/Tokyo'], ['njrsj', 'Asia/Tokyo']]) {
      state.search(query!)
      expect(state.view.entries[0]!.value, query).toBe(zone)
    }
  })

  it('has a Ukrainian name for every zone that the browser supports', () => {
    const missing = supportedTimeZones().filter(zone => zone !== 'UTC' && !zone.startsWith('Etc/') && !ukrainianTimeZoneCities[zone])
    expect(missing).toEqual([])
  })

  it('writes no time before the browser gives one, because the clock of a server is another one', () => {
    const state = createTimeZonePickerState('tz', { defaultValue: 'Europe/Kyiv', hour12: false, locale: 'en-GB' })
    expect(state.view.selected!.trailing).toBeUndefined()
    expect(state.tick(winter)).toBe(true)
    expect(state.view.selected!.trailing).toBe('14:00')
  })
})

describe('picker lists', () => {
  it('builds nothing for a closed picker, and one list while its options stay the same', () => {
    const names = vi.spyOn(Intl.DisplayNames.prototype, 'of')
    try {
      const options = { countries: ['UA', 'PL', 'DE'], preferred: ['UA'] }
      const state = createCountryPickerState('cp', options)
      expect(state.view.entries).toEqual([])
      expect(names).not.toHaveBeenCalled()
      state.show()
      const { items } = state
      expect(state.view.entries).toHaveLength(3)
      state.sync({ ...options, countries: [...options.countries], label: 'Country', disabled: false })
      expect(state.items).toBe(items)
      state.sync({ ...options, locale: 'uk' })
      expect(state.items.map(item => item.label)).toEqual(['Україна', 'Німеччина', 'Польща'])
    } finally {
      names.mockRestore()
    }
  })

  it('sorts by the Ukrainian alphabet', () => {
    const labels = listCountries({ locale: 'uk', countries: ['IE', 'IS', 'YE', 'IT', 'GH', 'GR', 'DE', 'ZW'] }).map(item => item.label)
    expect(labels).toEqual(['Гана', 'Греція', 'Ємен', 'Зімбабве', 'Ірландія', 'Ісландія', 'Італія', 'Німеччина'])
  })

  it('offers the currencies that are in use, and still names a stored old one', () => {
    const codes = currencyCodes()
    expect(new Set(codes).size).toBe(codes.length)
    for (const code of ['UAH', 'XCG', 'ZWG', 'SLE', 'VES']) expect(codes).toContain(code)
    for (const code of ['HRK', 'BGN', 'ANG', 'XAU', 'XXX']) expect(codes).not.toContain(code)
    const state = createCurrencyPickerState('curr', { defaultValue: 'hrk' })
    expect(state.view).toMatchObject({ value: 'HRK', displayText: 'Croatian Kuna' })
  })

  it('keeps an unknown value as it was stored', () => {
    for (const state of [
      createCountryPickerState('a', { defaultValue: 'Narnia', required: true }),
      createCurrencyPickerState('b', { defaultValue: 'gold bars', required: true }),
      createTimeZonePickerState('c', { defaultValue: 'Mars/Olympus', required: true }),
      createLanguagePickerState('d', { defaultValue: 'not a tag', required: true }),
    ]) {
      const { value, displayText, customValidity, empty } = state.view
      expect([displayText, customValidity, empty]).toEqual([value, '', false])
    }
    expect(createCountryPickerState('a', { defaultValue: 'Narnia' }).value).toBe('Narnia')
    // Names that every object has are not zones either.
    expect(createTimeZonePickerState('c', { defaultValue: 'constructor' }).view.displayText).toBe('constructor')
  })

  it('keeps a limited number of formatters, because stored values and locales can be anything', () => {
    const cache = new Map<string, object>()
    for (let index = 0; index < 5000; index += 1) cachedFormat(cache, `zone ${index}`, () => ({}))
    expect(cache.size).toBeLessThanOrEqual(1000)
    const last = cachedFormat(cache, 'zone 4999', () => ({}))
    expect(cachedFormat(cache, 'zone 4999', () => ({}))).toBe(last)
  })
})
