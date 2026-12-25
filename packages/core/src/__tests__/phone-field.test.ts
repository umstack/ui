import { describe, expect, it } from 'vitest'
import { PhoneFieldState } from '../phone-field.js'
import type { PhoneFieldOptions } from '../phone-field.js'

const create = (options: PhoneFieldOptions = {}) => new PhoneFieldState('p', { defaultCountry: 'UA', ...options })
/** Types at the end of the field, one key at a time. */
function type(state: PhoneFieldState, keys: string) {
  for (const data of keys) {
    const text = state.view.text + data
    state.input({ text, caret: text.length, inputType: 'insertText', data })
  }
  return state.view
}
const paste = (state: PhoneFieldState, text: string, caret = text.length) => state.input({ text, caret, inputType: 'insertFromPaste' })
const names = (state: PhoneFieldState) => state.view.entries.map(entry => entry.name)

describe('PhoneFieldState', () => {
  it('formats while typing and drops the trunk prefix from the value at once, from the text at the end', () => {
    const state = create()
    expect(type(state, '067123')).toMatchObject({ text: '067 123', value: '+38067123' })
    expect(type(state, '4567')).toMatchObject({ text: '067 123 45 67', value: '+380671234567', customValidity: '' })
    state.commit()
    expect(state.view).toMatchObject({ text: '67 123 45 67', value: '+380671234567' })
  })

  it.each([
    // [text after the browser's edit, cursor, input type, new text, new cursor]
    ['67 9123 45 67', 4, 'insertText', '67 912 34 567', 4],
    ['679 123 45 67', 3, 'insertText', '67 912 34 567', 4],
    ['7 123 45 67', 0, 'deleteContentBackward', '71 234 56 7', 0],
    ['67 13 45 67', 4, 'deleteContentBackward', '67 134 56 7', 4],
    // Backspace and Delete next to a space remove the digit beside it.
    ['67123 45 67', 2, 'deleteContentBackward', '61 234 56 7', 1],
    ['67123 45 67', 2, 'deleteContentForward', '67 234 56 7', 2],
    ['67 1x23 45 67', 5, 'insertText', '67 123 45 67', 4],
  ])('keeps the cursor beside the same digit: %s', (text, caret, inputType, expected, position) => {
    const state = create({ defaultValue: '+380671234567' })
    expect(state.input({ text, caret, inputType })).toBe(position)
    expect(state.view.text).toBe(expected)
  })

  it.each([
    ['+48 512 345 678', 'PL', '512 345 678', '+48512345678'],
    ['tel:+1 (416) 555-0123 ext. 12', 'CA', '416 555 0123', '+14165550123'],
    ['380671234567', 'UA', '67 123 45 67', '+380671234567'],
    ['48512345678', 'PL', '512 345 678', '+48512345678'],
    ['0048 512 345 678', 'PL', '512 345 678', '+48512345678'],
    ['(067) 123-45-67 доб. 5', 'UA', '067 123 45 67', '+380671234567'],
  ])('reads pasted %s', (text, country, expected, value) => {
    const state = create()
    expect(paste(state, text)).toBe(expected.length)
    expect([state.country, state.view.text, state.value]).toEqual([country, expected, value])
  })

  it('replaces existing digits with a full number but merges a fragment', () => {
    const state = create({ defaultValue: '+38067123' })
    paste(state, '67+48 512 345 678 123', 17)
    expect(state.value).toBe('+48512345678')
    const other = create({ defaultValue: '+38067123' })
    expect(paste(other, '67 994 123', 6)).toBe(6)
    expect(other.view.text).toBe('67 994 12 3')
  })

  it('follows a typed international number and moves its code to the button at the end', () => {
    const state = create()
    expect(type(state, '+1')).toMatchObject({ text: '+1', value: '', country: { code: 'US' } })
    expect(type(state, '416555')).toMatchObject({ text: '+1 416 555', country: { code: 'CA', callingCode: '+1' } })
    type(state, '0123')
    state.commit()
    expect(state.view).toMatchObject({ text: '416 555 0123', value: '+14165550123', country: { code: 'CA' } })
  })

  it('explains what is wrong with a number without losing it', () => {
    const problem = (options: PhoneFieldOptions, keys: string) => type(create(options), keys).customValidity
    expect(problem({}, '6712')).toBe('This number is too short. Add the missing digits.')
    expect(problem({}, '67123456789')).toBe('This number is too long. Remove the extra digits.')
    expect(problem({}, '+999')).toBe('Start with a country code, such as +380.')
    expect(problem({ defaultCountry: undefined }, '67')).toBe('Choose a country.')
    expect(problem({ countries: ['UA', 'PL'] }, '+1201')).toBe('Numbers from this country are not accepted. Choose another country.')
    expect(problem({ validate: value => value.startsWith('+38067') ? undefined : 'Unknown operator' }, '991234567')).toBe('Unknown operator')
    const state = create()
    type(state, '6712')
    state.commit()
    state.showValidation()
    expect(state.view).toMatchObject({ text: '67 12', value: '+3806712', error: 'This number is too short. Add the missing digits.', describedBy: 'p-error' })
  })

  it('keeps the national number when another country is chosen', () => {
    const state = create()
    type(state, '0671234567')
    state.show()
    expect(state.select('PL')).toBe(true)
    expect(state.view).toMatchObject({ text: '671 234 567', value: '+48671234567', open: false })
  })

  it('asks a controlled owner, survives late answers, and restores a rejected number', () => {
    const state = create({ value: '' })
    const edit = (key: string) => { type(state, key); state.request(state.value) }
    edit('6'); edit('7'); edit('1')
    state.sync({ defaultCountry: 'UA', value: '+38067' })
    expect(state.view.text).toBe('67 1')
    state.sync({ defaultCountry: 'UA', value: '+380671' })
    state.commit()
    expect(state.view.text).toBe('67 1')
    edit('9')
    state.commit()
    expect(state.view).toMatchObject({ text: '67 1', value: '+380671' })
    state.sync({ defaultCountry: 'UA', value: '+48512345678' })
    expect(state.view).toMatchObject({ text: '512 345 678', country: { code: 'PL' } })
    // Clearing keeps the country, so the next number needs no second choice.
    state.sync({ defaultCountry: 'UA', value: '' })
    expect(state.view).toMatchObject({ text: '', country: { code: 'PL' } })
  })

  it('takes a default country that arrives late unless the user has already acted', () => {
    const state = new PhoneFieldState('p')
    expect(state.view.countryLabel).toBe('Country: not selected')
    state.sync({ defaultCountry: 'PL' })
    expect(state.country).toBe('PL')
    state.show()
    state.select('DE')
    state.sync({ defaultCountry: 'UA' })
    expect(state.country).toBe('DE')
  })

  it('lists countries in the order of the locale and finds them by name, code, and calling code', () => {
    const state = create({ locale: 'uk' })
    state.show()
    expect(names(state).slice(0, 2)).toEqual(['Австралія', 'Австрія'])
    const find = (query: string) => { state.search(query); return names(state)[0] }
    expect(['укр', 'Ukraine', 'ua', '+380', '380', 'німеч', 'germany', 'usa'].map(find))
      .toEqual(['Україна', 'Україна', 'Україна', 'Україна', 'Україна', 'Німеччина', 'Німеччина', 'Сполучені Штати'])
    // The country with most +1 numbers comes first.
    expect(find('+1')).toBe('Сполучені Штати')
    state.search('zzz')
    expect(state.view).toMatchObject({ entries: [], activeId: undefined, status: 'No countries found.' })
    expect(state.select()).toBe(false)
  })

  it('offers only the listed countries and moves the highlight through them', () => {
    const state = create({ countries: ['UA', 'PL', 'DE', 'XX'] })
    state.show()
    expect(names(state)).toEqual(['Germany', 'Poland', 'Ukraine'])
    const active = () => state.view.entries.find(entry => entry.active)?.code
    expect([active(), state.view.entries.map(entry => entry.selected)]).toEqual(['UA', [false, false, true]])
    state.move(1)
    expect(active()).toBe('DE')
    state.move(10)
    expect(active()).toBe('UA')
    state.move(-1)
    expect(active()).toBe('PL')
  })

  it('ignores every edit while disabled or read-only', () => {
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      const state = create({ defaultValue: '+38067', required: true, ...lock })
      expect([state.show(), state.select('PL')]).toEqual([false, false])
      expect(type(state, '1')).toMatchObject({ text: '67', value: '+38067', customValidity: '', locked: true })
    }
  })
})
