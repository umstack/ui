import { describe, expect, it } from 'vitest'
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
