import { describe, expect, it } from 'vitest'
import { InputMask, maskValue } from '../input-mask.js'
import type { InputMaskSource } from '../input-mask.js'

/** Edits `|`-marked text: one mark is the caret, two marks are a selection. Returns the same notation. */
function edit(mask: InputMaskSource, marked: string, insert: string, backward?: boolean) {
  const rules = new InputMask(mask)
  const [start = '', selected, rest] = marked.split('|')
  const from = start.length
  const to = rest === undefined ? from : from + selected!.length
  const [a, b] = insert ? [from, to] : from !== to ? [from, to] : backward ? [from - 1, from] : [from, from + 1]
  const cells = rules.cells(marked.replaceAll('|', ''))
  expect(rules.describe(cells).masked).toBe(marked.replaceAll('|', ''))
  const result = rules.edit(cells, a, b, insert, insert ? undefined : backward)
  const { masked } = rules.describe(result.cells)
  return result.rejected ? 'rejected' : `${masked.slice(0, result.caret)}|${masked.slice(result.caret)}`
}

const plate = '@@ #### @@'

describe('presets', () => {
  it.each([
    ['edrpou', '12345678', '12345678', '12345678'],
    ['edrpou', 'ЄДРПОУ: 1234 5678', '12345678', '12345678'],
    ['rnokpp', '1234567890', '1234567890', '1234567890'],
    ['iban', 'UA213223130000026007233566001', 'UA21 3223 1300 0002 6007 2335 6600 1', 'UA213223130000026007233566001'],
    ['iban', 'IBAN: ua21 3223 1300 0002 6007 2335 66ab 1', 'UA21 3223 1300 0002 6007 2335 66AB 1', 'UA2132231300000260072335' + '66AB1'],
    ['iban', '213223130000026007233566001', 'UA21 3223 1300 0002 6007 2335 6600 1', 'UA213223130000026007233566001'],
    ['date', '12032024', '12.03.2024', '12032024'],
    ['date', '2024-03-12', '12.03.2024', '12032024'],
    ['date', '1/3/2024', '01.03.2024', '01032024'],
  ])('%s reads %s', (mask, text, masked, value) => {
    expect(maskValue(mask, text)).toEqual({ masked, value, complete: true })
  })

  it('refuses a foreign IBAN instead of turning its digits into a Ukrainian one', () => {
    expect(maskValue('iban', 'DE89 3704 0044 0532 0130 00')).toEqual({ masked: '', value: '', complete: false })
  })

  it('picks the numeric keyboard only for digits', () => {
    expect((['edrpou', 'rnokpp', 'date', 'iban', plate] as const).map(mask => new InputMask(mask).inputMode))
      .toEqual(['numeric', 'numeric', 'numeric', 'text', 'text'])
  })
})

describe('patterns', () => {
  it('takes Ukrainian letters, in composed or decomposed form', () => {
    expect(maskValue(plate, 'їҐ1234єі').masked).toBe('їҐ 1234 єі')
    expect(maskValue('@@', 'і\u0308и\u0306')).toMatchObject({ value: 'їй', complete: true })
  })

  it('supports custom slots, escapes, and closing separators', () => {
    const hex = { pattern: '\\##HH-H', slots: { H: { accept: /[\da-f]/gi, transform: (char: string) => char.toUpperCase() } } }
    expect(maskValue(hex, '1abc')).toMatchObject({ masked: '#1AB-C', value: '1ABC' })
    expect(maskValue('(##)', '1').masked).toBe('(1')
    expect(maskValue('(##)', '12').masked).toBe('(12)')
    expect(maskValue('---', 'abc')).toEqual({ masked: '', value: '', complete: false })
  })

  it('tells a pasted prefix from the same digits typed as the value', () => {
    const phone = { pattern: ' (###) ###-##-##', prefix: '+38' }
    const full = '+38 (050) 123-45-67'
    for (const text of ['+38 (050) 123-45-67', '+380501234567', '380501234567', '0501234567']) {
      expect(maskValue(phone, text)).toEqual({ masked: full, value: '+380501234567', complete: true })
    }
    expect(edit(phone, '|', '3')).toBe('+38 (3|')
    expect(edit(phone, '|', '+38050')).toBe('+38 (050|')
  })

  it('reads its own raw value back, also with a gap or an ambiguous prefix', () => {
    for (const [mask, value] of [[plate, '_B1234'], [{ pattern: '###', prefix: '38' }, '383']] as const) {
      expect(maskValue(mask, value).value).toBe(value)
    }
  })
})

describe('edits', () => {
  it.each([
    ['typing at the end adds the separator', 'date', '12|', '0', '12.0|'],
    ['typing in the middle moves the rest', 'date', '1|2.0', '9', '19|.20'],
    ['a typed separator is stepped over', 'date', '12|.03', '.', '12.|03'],
    ['a typed separator completes a short group', 'date', '12.3|', '.', '12.03|'],
    ['a full mask refuses more, like maxlength', 'edrpou', '1234|5678', '9', 'rejected'],
    ['a character of the wrong kind is refused', 'edrpou', '12|', 'я', 'rejected'],
    ['a wrong key does not erase the selection', 'edrpou', '1|23|4', 'x', 'rejected'],
    ['a selection is replaced', 'date', '|12.0|3', '4', '4|3'],
    ['a long paste stops at the end', 'edrpou', '123|', '4567890', '12345678|'],
    ['a paste keeps what follows it', 'edrpou', '12|78', '34-56-99', '123456|78'],
    ['a paste into a formatted value', 'date', '12|', '.03.2024', '12.03.2024|'],
    ['the caret goes past a closing bracket', '(##)', '(1|', '2', '(12)|'],
  ])('%s', (_, mask, before, insert, after) => {
    expect(edit(mask, before, insert)).toBe(after)
  })

  it.each([
    ['Backspace drops an unused separator', 'date', '12.0|', true, '12|'],
    ['Backspace after a separator removes the digit before it', 'date', '12.|03', true, '1|0.3'],
    ['Delete before a separator removes the digit after it', 'date', '12|.03', false, '12.|3'],
    ['Backspace after a closing bracket', '(##)', '(12)|', true, '(1|'],
    ['Backspace in the prefix does nothing', 'iban', 'UA|21', true, 'UA|21'],
    ['a deleted selection closes up', 'date', '1|2.0|3.2024', true, '1|3.20.24'],
    ['clearing everything also clears the prefix', 'iban', '|UA21 3|', true, '|'],
    ['a gap protects characters that fit nowhere else', plate, 'A|B| 1234 CD', true, 'A|_ 1234 CD'],
    ['Delete steps over a gap', plate, '|_B 1234', false, '_|B 1234'],
  ])('%s', (_, mask, before, backward, after) => {
    expect(edit(mask, before, '', backward)).toBe(after)
  })

  it('fills a gap without moving the rest', () => {
    expect(edit(plate, 'A|_ 1234 CD', 'К')).toBe('AК| 1234 CD')
    expect(maskValue(plate, 'A_ 1234 CD')).toEqual({ masked: 'A_ 1234 CD', value: 'A_1234CD', complete: false })
  })
})
